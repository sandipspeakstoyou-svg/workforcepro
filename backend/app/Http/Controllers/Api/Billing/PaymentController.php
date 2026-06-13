<?php

namespace App\Http\Controllers\Api\Billing;

use App\Http\Controllers\Controller;
use App\Models\Payment;
use App\Models\Plan;
use App\Services\RazorpayService;
use App\Services\SubscriptionService;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class PaymentController extends Controller
{
    public function __construct(
        protected RazorpayService $razorpay,
        protected SubscriptionService $subscriptions,
    ) {}

    public function index(Request $request)
    {
        $payments = Payment::with('plan')
            ->latest()
            ->paginate((int) $request->input('per_page', 15));

        return ApiResponse::success($payments, 'Payments retrieved.');
    }

    /** Create a Razorpay order for a plan + billing cycle. */
    public function createOrder(Request $request)
    {
        $data = $request->validate([
            'plan_id'       => ['required', 'exists:plans,id'],
            'billing_cycle' => ['required', Rule::in(['monthly', 'yearly'])],
        ]);

        $plan = Plan::findOrFail($data['plan_id']);
        $amount = $this->subscriptions->priceFor($plan, $data['billing_cycle']);

        if ($amount <= 0) {
            return ApiResponse::error('This plan/cycle is not purchasable.', 422);
        }

        $company = $request->user()->company;
        $receipt = 'WFP-' . $company->id . '-' . Str::upper(Str::random(8));

        try {
            $order = $this->razorpay->createOrder($amount, $receipt, [
                'company_id' => (string) $company->id,
                'plan_id'    => (string) $plan->id,
                'cycle'      => $data['billing_cycle'],
            ]);
        } catch (\Throwable $e) {
            return ApiResponse::error('Could not create payment order: ' . $e->getMessage(), 502);
        }

        $payment = Payment::create([
            'company_id'        => $company->id,
            'plan_id'           => $plan->id,
            'gateway'           => 'razorpay',
            'razorpay_order_id' => $order['order_id'],
            'amount'            => $amount,
            'currency'          => 'INR',
            'billing_cycle'     => $data['billing_cycle'],
            'status'            => 'created',
        ]);

        return ApiResponse::success([
            'payment_id'    => $payment->id,
            'razorpay_key'  => $this->razorpay->key(),
            'order_id'      => $order['order_id'],
            'amount'        => $order['amount'],   // paise (for Checkout)
            'currency'      => $order['currency'],
            'plan'          => $plan->name,
            'billing_cycle' => $data['billing_cycle'],
            'prefill'       => [
                'name'    => $request->user()->name,
                'email'   => $request->user()->email,
                'contact' => $request->user()->mobile,
            ],
        ], 'Order created.');
    }

    /** Verify Razorpay signature, mark payment paid, activate the subscription. */
    public function verify(Request $request)
    {
        $data = $request->validate([
            'razorpay_order_id'   => ['required', 'string'],
            'razorpay_payment_id' => ['required', 'string'],
            'razorpay_signature'  => ['required', 'string'],
        ]);

        $payment = Payment::where('razorpay_order_id', $data['razorpay_order_id'])->firstOrFail();

        $valid = $this->razorpay->verifySignature(
            $data['razorpay_order_id'],
            $data['razorpay_payment_id'],
            $data['razorpay_signature'],
        );

        if (! $valid) {
            $payment->update(['status' => 'failed']);
            return ApiResponse::error('Payment signature verification failed.', 422);
        }

        $plan = Plan::findOrFail($payment->plan_id);
        $company = $request->user()->company;

        $subscription = $this->subscriptions->activate(
            $company, $plan, $payment->billing_cycle, (float) $payment->amount
        );

        $payment->update([
            'razorpay_payment_id' => $data['razorpay_payment_id'],
            'razorpay_signature'  => $data['razorpay_signature'],
            'subscription_id'     => $subscription->id,
            'status'              => 'paid',
            'invoice_number'      => 'INV-' . now()->format('Ymd') . '-' . $payment->id,
            'paid_at'             => now(),
        ]);

        return ApiResponse::success([
            'payment'      => $payment->fresh(),
            'subscription' => $subscription->load('plan'),
        ], 'Payment successful. Subscription activated.');
    }
}
