-- CreateTable
CREATE TABLE `Absensi` (
    `id` VARCHAR(191) NOT NULL,
    `siswaId` VARCHAR(191) NOT NULL,
    `kelasId` VARCHAR(191) NOT NULL,
    `tanggal` DATE NOT NULL,
    `status` ENUM('HADIR', 'IZIN', 'SAKIT') NOT NULL,
    `catatan` TEXT NULL,
    `dicatatOlehId` VARCHAR(191) NOT NULL,
    `diubahOlehId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Absensi_kelasId_tanggal_idx`(`kelasId`, `tanggal`),
    UNIQUE INDEX `Absensi_siswaId_tanggal_key`(`siswaId`, `tanggal`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Tabungan` (
    `id` VARCHAR(191) NOT NULL,
    `siswaId` VARCHAR(191) NOT NULL,
    `tanggal` DATE NOT NULL,
    `nominal` DECIMAL(12, 2) NOT NULL,
    `ceklisKesesuaian` BOOLEAN NOT NULL DEFAULT false,
    `catatan` TEXT NULL,
    `dicatatOlehId` VARCHAR(191) NOT NULL,
    `divalidasiOlehId` VARCHAR(191) NULL,
    `divalidasiPada` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Tabungan_siswaId_tanggal_idx`(`siswaId`, `tanggal`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Pembayaran` (
    `id` VARCHAR(191) NOT NULL,
    `siswaId` VARCHAR(191) NOT NULL,
    `tahunAjaranId` VARCHAR(191) NOT NULL,
    `jenis` ENUM('SPP', 'DAFTAR_ULANG') NOT NULL,
    `periode` VARCHAR(64) NOT NULL,
    `nominal` DECIMAL(12, 2) NOT NULL,
    `nominalTerbayar` DECIMAL(12, 2) NOT NULL,
    `status` ENUM('BELUM', 'SEBAGIAN', 'LUNAS', 'TERVALIDASI') NOT NULL DEFAULT 'BELUM',
    `catatan` TEXT NULL,
    `dicatatOlehId` VARCHAR(191) NOT NULL,
    `tervalidasiOlehId` VARCHAR(191) NULL,
    `tervalidasiPada` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Pembayaran_siswaId_status_idx`(`siswaId`, `status`),
    INDEX `Pembayaran_tahunAjaranId_idx`(`tahunAjaranId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Tugas` (
    `id` VARCHAR(191) NOT NULL,
    `judul` VARCHAR(180) NOT NULL,
    `mapelId` VARCHAR(191) NOT NULL,
    `kelasId` VARCHAR(191) NOT NULL,
    `tenggat` DATETIME(3) NOT NULL,
    `instruksi` TEXT NOT NULL,
    `mediaKey` VARCHAR(255) NULL,
    `mediaName` VARCHAR(255) NULL,
    `mediaMime` VARCHAR(120) NULL,
    `pembuatId` VARCHAR(191) NOT NULL,
    `peranPembuat` ENUM('TU_UMUM', 'TU_KEUANGAN', 'GURU_KELAS', 'GURU_BIDANG', 'TIM_KEAGAMAAN', 'ORANG_TUA') NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Tugas_kelasId_tenggat_idx`(`kelasId`, `tenggat`),
    INDEX `Tugas_pembuatId_idx`(`pembuatId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Jurnal` (
    `id` VARCHAR(191) NOT NULL,
    `tanggal` DATE NOT NULL,
    `mapelId` VARCHAR(191) NOT NULL,
    `kelasId` VARCHAR(191) NOT NULL,
    `bab` VARCHAR(160) NOT NULL,
    `kegiatan` TEXT NOT NULL,
    `kejadianLuarBiasa` TEXT NULL,
    `pembuatId` VARCHAR(191) NOT NULL,
    `peranPembuat` ENUM('TU_UMUM', 'TU_KEUANGAN', 'GURU_KELAS', 'GURU_BIDANG', 'TIM_KEAGAMAAN', 'ORANG_TUA') NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Jurnal_kelasId_tanggal_idx`(`kelasId`, `tanggal`),
    INDEX `Jurnal_pembuatId_idx`(`pembuatId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Absensi` ADD CONSTRAINT `Absensi_siswaId_fkey` FOREIGN KEY (`siswaId`) REFERENCES `Siswa`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Absensi` ADD CONSTRAINT `Absensi_kelasId_fkey` FOREIGN KEY (`kelasId`) REFERENCES `Kelas`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Absensi` ADD CONSTRAINT `Absensi_dicatatOlehId_fkey` FOREIGN KEY (`dicatatOlehId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Absensi` ADD CONSTRAINT `Absensi_diubahOlehId_fkey` FOREIGN KEY (`diubahOlehId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Tabungan` ADD CONSTRAINT `Tabungan_siswaId_fkey` FOREIGN KEY (`siswaId`) REFERENCES `Siswa`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Tabungan` ADD CONSTRAINT `Tabungan_dicatatOlehId_fkey` FOREIGN KEY (`dicatatOlehId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Tabungan` ADD CONSTRAINT `Tabungan_divalidasiOlehId_fkey` FOREIGN KEY (`divalidasiOlehId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Pembayaran` ADD CONSTRAINT `Pembayaran_siswaId_fkey` FOREIGN KEY (`siswaId`) REFERENCES `Siswa`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Pembayaran` ADD CONSTRAINT `Pembayaran_tahunAjaranId_fkey` FOREIGN KEY (`tahunAjaranId`) REFERENCES `TahunAjaran`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Pembayaran` ADD CONSTRAINT `Pembayaran_dicatatOlehId_fkey` FOREIGN KEY (`dicatatOlehId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Pembayaran` ADD CONSTRAINT `Pembayaran_tervalidasiOlehId_fkey` FOREIGN KEY (`tervalidasiOlehId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Tugas` ADD CONSTRAINT `Tugas_mapelId_fkey` FOREIGN KEY (`mapelId`) REFERENCES `MataPelajaran`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Tugas` ADD CONSTRAINT `Tugas_kelasId_fkey` FOREIGN KEY (`kelasId`) REFERENCES `Kelas`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Tugas` ADD CONSTRAINT `Tugas_pembuatId_fkey` FOREIGN KEY (`pembuatId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Jurnal` ADD CONSTRAINT `Jurnal_mapelId_fkey` FOREIGN KEY (`mapelId`) REFERENCES `MataPelajaran`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Jurnal` ADD CONSTRAINT `Jurnal_kelasId_fkey` FOREIGN KEY (`kelasId`) REFERENCES `Kelas`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Jurnal` ADD CONSTRAINT `Jurnal_pembuatId_fkey` FOREIGN KEY (`pembuatId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
