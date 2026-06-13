<?php

namespace App\Services;

use Razorpay\Api\Api;

/**
 * Thin wrapper around the Razorpay PHP SDK. Keys come from config/services.php
 * (env RAZORPAY_KEY / RAZORPAY_SECRET).
 */
class RazorpayService
{
    protected Api $api;

    public function __construct()
    {
        $this->api = new Api(config('services.razorpay.key'), config('services.razorpay.secret'));
    }

    public function key(): string
    {
        return (string) config('services.razorpay.key');
    }

    /** Create an order. Amount is in major units (INR rupees); converted to paise. */
    public function createOrder(float $amount, string $receipt, array $notes = []): array
    {
        $order = $this->api->order->create([
            'amount'   => (int) round($amount * 100), // paise
            'currency' => 'INR',
            'receipt'  => $receipt,
            'notes'    => $notes,
        ]);

        return [
            'order_id' => $order['id'],
            'amount'   => $order['amount'],
            'currency' => $order['currency'],
            'receipt'  => $order['receipt'],
        ];
    }

    /** Verify the payment signature returned by Razorpay Checkout. */
    public function verifySignature(string $orderId, string $paymentId, string $signature): bool
    {
        try {
            $this->api->utility->verifyPaymentSignature([
                'razorpay_order_id'   => $orderId,
                'razorpay_payment_id' => $paymentId,
                'razorpay_signature'  => $signature,
            ]);
            return true;
        } catch (\Throwable $e) {
            return false;
        }
    }
}
