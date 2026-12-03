<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table) {
            // Null: on sale now. A future date: "Coming soon" until then.
            $table->timestamp('launches_at')->nullable()->after('is_active')->index();
        });

        Schema::create('launch_alerts', function (Blueprint $table) {
            $table->id();
            $table->string('email');
            $table->foreignId('product_id')->constrained()->cascadeOnDelete();
            $table->string('token', 64)->unique();
            $table->timestamp('notified_at')->nullable();
            $table->timestamps();

            $table->unique(['email', 'product_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('launch_alerts');
        Schema::table('products', fn (Blueprint $table) => $table->dropColumn('launches_at'));
    }
};
