-- CreateTable
CREATE TABLE `NotifikasiConfig` (
    `id` VARCHAR(191) NOT NULL,
    `triggerTugasBuat` BOOLEAN NOT NULL DEFAULT true,
    `triggerTugasUbah` BOOLEAN NOT NULL DEFAULT true,
    `triggerAbsensi` BOOLEAN NOT NULL DEFAULT false,
    `triggerPembayaran` BOOLEAN NOT NULL DEFAULT false,
    `triggerJurnal` BOOLEAN NOT NULL DEFAULT false,
    `waTemplateName` VARCHAR(120) NOT NULL DEFAULT 'info_tugas_siswa',
    `maxRetries` INTEGER NOT NULL DEFAULT 3,
    `updatedById` VARCHAR(191) NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Notifikasi` (
    `id` VARCHAR(191) NOT NULL,
    `tipe` VARCHAR(32) NOT NULL,
    `tugasId` VARCHAR(191) NULL,
    `siswaId` VARCHAR(191) NULL,
    `penerimaUserId` VARCHAR(191) NULL,
    `nomorTujuan` VARCHAR(32) NOT NULL,
    `persetujuanSnapshot` BOOLEAN NOT NULL DEFAULT false,
    `payloadJson` JSON NOT NULL,
    `messageId` VARCHAR(128) NULL,
    `status` ENUM('MENUNGGU', 'TERKIRIM', 'GAGAL', 'DIABAIKAN_TANPA_IZIN') NOT NULL DEFAULT 'MENUNGGU',
    `jumlahPercobaan` INTEGER NOT NULL DEFAULT 0,
    `lastError` TEXT NULL,
    `dikirimPada` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Notifikasi_status_createdAt_idx`(`status`, `createdAt`),
    INDEX `Notifikasi_tugasId_idx`(`tugasId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `NotifikasiConfig` ADD CONSTRAINT `NotifikasiConfig_updatedById_fkey` FOREIGN KEY (`updatedById`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Notifikasi` ADD CONSTRAINT `Notifikasi_tugasId_fkey` FOREIGN KEY (`tugasId`) REFERENCES `Tugas`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Notifikasi` ADD CONSTRAINT `Notifikasi_siswaId_fkey` FOREIGN KEY (`siswaId`) REFERENCES `Siswa`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Notifikasi` ADD CONSTRAINT `Notifikasi_penerimaUserId_fkey` FOREIGN KEY (`penerimaUserId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
