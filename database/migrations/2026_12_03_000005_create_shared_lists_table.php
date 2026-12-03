<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // A snapshot of someone's saved items behind an unguessable link, e.g. for gift hints.
        Schema::create('shared_lists', function (Blueprint $table) {
            $table->id();
            $table->string('token', 32)->unique();
            $table->json('product_ids');
            // First name only, shown as "Sam's saved pieces"; null for guests.
            $table->string('from_name', 60)->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('shared_lists');
    }
};
