<?php

namespace App\Mail;

use App\Models\Enquiry;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class EnquiryLeadMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public Enquiry $enquiry,
        public ?string $fromAddress = null,
        public ?string $fromName = null,
    ) {}

    public function envelope(): Envelope
    {
        $env = new Envelope(subject: 'New Lead Enquiry: ' . ($this->enquiry->name ?: 'Website Visitor'));
        if ($this->fromAddress) {
            $env->from = new \Illuminate\Mail\Mailables\Address($this->fromAddress, $this->fromName ?: 'WorkForcePro');
        }
        return $env;
    }

    public function content(): Content
    {
        return new Content(view: 'mail.enquiry', with: ['enquiry' => $this->enquiry]);
    }
}
