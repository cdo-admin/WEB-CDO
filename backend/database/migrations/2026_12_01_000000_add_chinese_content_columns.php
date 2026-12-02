<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Kolom 中文 (Mandarin) untuk isi website yang diedit dari admin, di samping kolom English yang sudah ada.
 * Kosong = website memakai kamus 中文 bawaan, lalu teks English.
 */
return new class extends Migration
{
    private const ITEM_TABLES = ['job_openings', 'portfolio_items', 'gallery_items'];

    public function up(): void
    {
        Schema::table('site_contents', function (Blueprint $table) {
            $table->longText('value_zh')->nullable()->after('value_en');
        });
        foreach (self::ITEM_TABLES as $t) {
            Schema::table($t, function (Blueprint $table) {
                $table->json('zh')->nullable()->after('en');
            });
        }
    }

    public function down(): void
    {
        Schema::table('site_contents', function (Blueprint $table) {
            $table->dropColumn('value_zh');
        });
        foreach (self::ITEM_TABLES as $t) {
            Schema::table($t, function (Blueprint $table) {
                $table->dropColumn('zh');
            });
        }
    }
};
