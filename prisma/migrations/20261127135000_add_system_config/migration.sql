-- CreateTable
CREATE TABLE `SystemConfig` (
    `id` VARCHAR(191) NOT NULL,
    `namaAplikasi` VARCHAR(120) NOT NULL DEFAULT 'Sistem Informasi Sekolah',
    `namaSekolah` VARCHAR(120) NOT NULL DEFAULT 'SD Al Wathoniyah 9',
    `subjudul` VARCHAR(160) NOT NULL DEFAULT 'Jakarta Timur',
    `npsn` VARCHAR(32) NULL,
    `alamat` TEXT NULL,
    `telepon` VARCHAR(40) NULL,
    `email` VARCHAR(120) NULL,
    `website` VARCHAR(160) NULL,
    `teksFooter` VARCHAR(200) NOT NULL DEFAULT '© 2026 SD Al Wathoniyah 9. Sistem Informasi Sekolah.',
    `waPrefix` VARCHAR(64) NOT NULL DEFAULT 'SD Al Wathoniyah 9',
    `warnaTema` VARCHAR(24) NOT NULL DEFAULT 'emerald',
    `maintenanceMode` BOOLEAN NOT NULL DEFAULT false,
    `maintenanceMessage` TEXT NOT NULL,
    `logoData` LONGTEXT NULL,
    `logoMime` VARCHAR(64) NULL,
    `logoUpdatedAt` DATETIME(3) NULL,
    `faviconData` LONGTEXT NULL,
    `faviconMime` VARCHAR(64) NULL,
    `faviconUpdatedAt` DATETIME(3) NULL,
    `updatedById` VARCHAR(191) NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `SystemConfig` ADD CONSTRAINT `SystemConfig_updatedById_fkey` FOREIGN KEY (`updatedById`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
