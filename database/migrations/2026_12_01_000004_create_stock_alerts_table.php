<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** "Email me when it's back": one row per address and sold-out variant, sent once. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('stock_alerts', function (Blueprint $table) {
            $table->id();
            $table->string('email');
            $table->foreignId('product_id')->constrained()->cascadeOnDelete();
            $table->string('colour');
            $table->string('size');
            // For the one-click "stop" link in the email.
            $table->string('token', 64)->unique();
            $table->timestamp('notified_at')->nullable();
            $table->timestamps();

            $table->unique(['email', 'product_id', 'colour', 'size']);
            $table->index(['notified_at', 'product_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stock_alerts');
    }
};
