<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class WelcomeLoginMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public string $name,
        public string $companyName,
        public string $companyCode,
        public string $identifier,
        public string $password,
        public string $loginUrl,
        public ?string $fromAddress = null,
        public ?string $fromName = null,
    ) {}

    public function envelope(): Envelope
    {
        $env = new Envelope(subject: 'Your ' . $this->companyName . ' portal login');
        if ($this->fromAddress) {
            $env->from = new Address($this->fromAddress, $this->fromName ?: $this->companyName);
        }
        return $env;
    }

    public function content(): Content
    {
        return new Content(view: 'mail.welcome-login');
    }
}
