<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class PrayerController extends Controller
{
    /**
     * Ambil data absen sholat pada tanggal tertentu
     */
    public function getDailyLog(Request $request, $date)
    {
        $userId = $request->user()?->id ?? null;

        $log = DB::table('prayer_logs')
            ->where('user_id', $userId)
            ->where('prayer_date', $date)
            ->first();

        if (!$log) {
            return response()->json([
                'success' => true,
                'data' => [
                    'prayer_date' => $date,
                    'subuh' => false,
                    'dzuhur' => false,
                    'ashar' => false,
                    'maghrib' => false,
                    'isya' => false,
                    'daily_points' => 0
                ]
            ]);
        }

        return response()->json([
            'success' => true,
            'data' => [
                'prayer_date' => $log->prayer_date,
                'subuh' => (bool)$log->subuh,
                'dzuhur' => (bool)$log->dzuhur,
                'ashar' => (bool)$log->ashar,
                'maghrib' => (bool)$log->maghrib,
                'isya' => (bool)$log->isya,
                'daily_points' => (int)$log->daily_points
            ]
        ]);
    }

    /**
     * Toggle atau simpan checklist sholat per waktu secara bertahap
     * Aturan: Tidak menimpa waktu sholat lain di tanggal yang sama
     */
    public function togglePrayer(Request $request)
    {
        $validated = $request->validate([
            'date' => 'required|date_format:Y-m-d',
            'time' => 'required|in:subuh,dzuhur,ashar,maghrib,isya',
            'status' => 'nullable|boolean', // jika null, akan di-toggle (negasi)
        ]);

        $userId = $request->user()?->id ?? null;
        $date = $validated['date'];
        $time = $validated['time'];

        $existing = DB::table('prayer_logs')
            ->where('user_id', $userId)
            ->where('prayer_date', $date)
            ->first();

        if ($existing) {
            $newStatus = isset($validated['status']) ? (bool)$validated['status'] : !(bool)$existing->$time;

            // Update hanya kolom sholat yang dituju tanpa merusak kolom sholat lainnya
            $subuh = ($time === 'subuh') ? $newStatus : (bool)$existing->subuh;
            $dzuhur = ($time === 'dzuhur') ? $newStatus : (bool)$existing->dzuhur;
            $ashar = ($time === 'ashar') ? $newStatus : (bool)$existing->ashar;
            $maghrib = ($time === 'maghrib') ? $newStatus : (bool)$existing->maghrib;
            $isya = ($time === 'isya') ? $newStatus : (bool)$existing->isya;
            $points = (int)$subuh + (int)$dzuhur + (int)$ashar + (int)$maghrib + (int)$isya;

            DB::table('prayer_logs')
                ->where('id', $existing->id)
                ->update([
                    $time => $newStatus,
                    'daily_points' => $points,
                    'updated_at' => now(),
                ]);

            $record = [
                'prayer_date' => $date,
                'subuh' => $subuh,
                'dzuhur' => $dzuhur,
                'ashar' => $ashar,
                'maghrib' => $maghrib,
                'isya' => $isya,
                'daily_points' => $points,
            ];
        } else {
            $newStatus = isset($validated['status']) ? (bool)$validated['status'] : true;
            $record = [
                'user_id' => $userId,
                'prayer_date' => $date,
                'subuh' => ($time === 'subuh') ? $newStatus : false,
                'dzuhur' => ($time === 'dzuhur') ? $newStatus : false,
                'ashar' => ($time === 'ashar') ? $newStatus : false,
                'maghrib' => ($time === 'maghrib') ? $newStatus : false,
                'isya' => ($time === 'isya') ? $newStatus : false,
                'daily_points' => $newStatus ? 1 : 0,
                'created_at' => now(),
                'updated_at' => now(),
            ];

            DB::table('prayer_logs')->insert($record);
        }

        return response()->json([
            'success' => true,
            'message' => "Sholat {$time} berhasil diperbarui",
            'data' => $record,
        ]);
    }

    /**
     * Hitung Persentase & Statistik "Bekal Ibadah" dalam Siklus 30 Hari
     * Target Maksimal = 30 hari x 5 waktu = 150 kali sholat
     * Rumus: Persentase = (Total Sholat Dikerjakan dalam 30 Hari / 150) * 100%
     */
    public function get30DayStats(Request $request)
    {
        $userId = $request->user()?->id ?? null;
        $endDate = $request->query('end_date') ? Carbon::parse($request->query('end_date')) : Carbon::today();
        $startDate = (clone $endDate)->subDays(29); // Total rentang 30 hari

        $logs = DB::table('prayer_logs')
            ->where('user_id', $userId)
            ->whereBetween('prayer_date', [$startDate->toDateString(), $endDate->toDateString()])
            ->get();

        $totalPrayers = 0;
        $perfectDaysCount = 0; // hari dengan 5/5 waktu sholat

        foreach ($logs as $log) {
            $dayTotal = (int)$log->subuh + (int)$log->dzuhur + (int)$log->ashar + (int)$log->maghrib + (int)$log->isya;
            $totalPrayers += $dayTotal;
            if ($dayTotal >= 5) {
                $perfectDaysCount++;
            }
        }

        const TARGET_30_DAYS = 150; // 30 hari x 5 waktu
        $percentage = round(($totalPrayers / TARGET_30_DAYS) * 100, 1);
        if ($percentage > 100) $percentage = 100;

        // Kategori Tingkatan & Pesan Motivasi
        if ($percentage >= 80) {
            $status = 'excellent';
            $badgeText = 'Sangat Baik';
            $color = '#10b981'; // Hijau / Emas
            $message = $percentage == 100 
                ? 'Alhamdulillah, bekal 30 harimu penuh (150/150)! Pertahankan istiqomahnya.' 
                : 'Masya Allah, bekal ibadahmu sangat terjaga! Terus istiqomah melangkah.';
        } elseif ($percentage >= 50) {
            $status = 'good';
            $badgeText = 'Cukup Baik';
            $color = '#f59e0b'; // Kuning / Amber
            $message = 'Bekal ibadahmu cukup baik, terus tingkatkan agar semakin berkah dan konsisten.';
        } else {
            $status = 'need_improvement';
            $badgeText = 'Perlu Ditingkatkan';
            $color = '#64748b'; // Abu-abu / Oranye lembut
            $message = 'Jangan berkecil hati. Jadikan hari ini momentum baru untuk memperbaiki sholat 5 waktu.';
        }

        return response()->json([
            'success' => true,
            'data' => [
                'start_date' => $startDate->toDateString(),
                'end_date' => $endDate->toDateString(),
                'total_prayers_completed' => $totalPrayers,
                'target_prayers' => TARGET_30_DAYS,
                'percentage' => $percentage,
                'formatted_percentage' => (floor($percentage) == $percentage) ? (int)$percentage . '%' : $percentage . '%',
                'perfect_days_count' => $perfectDaysCount,
                'status' => $status,
                'badge_text' => $badgeText,
                'color' => $color,
                'motivational_message' => $message,
            ]
        ]);
    }
}
