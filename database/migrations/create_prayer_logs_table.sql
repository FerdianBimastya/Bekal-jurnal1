-- ==============================================================================
-- DATABASE MIGRATION: Tabel Absen Sholat 5 Waktu & Bekal Ibadah (MySQL / MariaDB)
-- Aplikasi: Jurnal "Bekal"
-- ==============================================================================

CREATE TABLE IF NOT EXISTS `prayer_logs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NULL DEFAULT NULL COMMENT 'ID Pengguna jika menggunakan sistem multi-user',
  `prayer_date` DATE NOT NULL COMMENT 'Tanggal sholat (format YYYY-MM-DD)',
  `subuh` TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'Status sholat Subuh (0: belum, 1: sudah)',
  `dzuhur` TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'Status sholat Dzuhur (0: belum, 1: sudah)',
  `ashar` TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'Status sholat Ashar (0: belum, 1: sudah)',
  `maghrib` TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'Status sholat Maghrib (0: belum, 1: sudah)',
  `isya` TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'Status sholat Isya (0: belum, 1: sudah)',
  `daily_points` TINYINT UNSIGNED GENERATED ALWAYS AS (`subuh` + `dzuhur` + `ashar` + `maghrib` + `isya`) STORED COMMENT 'Poin ibadah harian (0 - 5 poin)',
  `notes` VARCHAR(255) NULL DEFAULT NULL COMMENT 'Catatan tambahan harian (opsional)',
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_user_prayer_date` (`user_id`, `prayer_date`),
  KEY `idx_prayer_date` (`prayer_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Query untuk menghitung Persentase Bekal Ibadah 30 Hari Terakhir:
-- Maksimum target: 30 hari x 5 waktu = 150 waktu sholat
-- Rumus: ROUND((SUM(subuh + dzuhur + ashar + maghrib + isya) / 150) * 100, 1)
/*
SELECT 
  COUNT(id) AS logged_days,
  COALESCE(SUM(subuh + dzuhur + ashar + maghrib + isya), 0) AS total_sholat_30_hari,
  150 AS target_sholat_30_hari,
  ROUND((COALESCE(SUM(subuh + dzuhur + ashar + maghrib + isya), 0) / 150.0) * 100, 1) AS persentase_bekal
FROM `prayer_logs`
WHERE `prayer_date` BETWEEN DATE_SUB(CURDATE(), INTERVAL 29 DAY) AND CURDATE();
*/
