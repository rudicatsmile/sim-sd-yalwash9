-- CreateTable
CREATE TABLE `User` (
    `id` VARCHAR(191) NOT NULL,
    `username` VARCHAR(64) NOT NULL,
    `nama` VARCHAR(120) NOT NULL,
    `kontak` VARCHAR(32) NULL,
    `passwordHash` VARCHAR(255) NOT NULL,
    `peran` ENUM('TU_UMUM', 'TU_KEUANGAN', 'GURU_KELAS', 'GURU_BIDANG', 'TIM_KEAGAMAAN', 'ORANG_TUA') NOT NULL,
    `statusAktif` BOOLEAN NOT NULL DEFAULT true,
    `waConsent` BOOLEAN NOT NULL DEFAULT false,
    `waConsentAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `User_username_key`(`username`),
    INDEX `User_peran_statusAktif_idx`(`peran`, `statusAktif`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `LoginAttempt` (
    `id` VARCHAR(191) NOT NULL,
    `identifier` VARCHAR(128) NOT NULL,
    `attempts` INTEGER NOT NULL DEFAULT 0,
    `lockedUntil` DATETIME(3) NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `LoginAttempt_identifier_key`(`identifier`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `TahunAjaran` (
    `id` VARCHAR(191) NOT NULL,
    `nama` VARCHAR(32) NOT NULL,
    `semester` ENUM('GANJIL', 'GENAP') NOT NULL,
    `isAktif` BOOLEAN NOT NULL DEFAULT false,
    `nilaiTerkunci` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `TahunAjaran_nama_semester_key`(`nama`, `semester`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Kelas` (
    `id` VARCHAR(191) NOT NULL,
    `nama` VARCHAR(32) NOT NULL,
    `jenjang` VARCHAR(16) NOT NULL,
    `tahunAjaranId` VARCHAR(191) NOT NULL,
    `waliKelasId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Kelas_waliKelasId_idx`(`waliKelasId`),
    UNIQUE INDEX `Kelas_nama_tahunAjaranId_key`(`nama`, `tahunAjaranId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Siswa` (
    `id` VARCHAR(191) NOT NULL,
    `nis` VARCHAR(32) NOT NULL,
    `nisn` VARCHAR(32) NOT NULL,
    `nama` VARCHAR(120) NOT NULL,
    `jenisKelamin` ENUM('L', 'P') NOT NULL,
    `tempatLahir` VARCHAR(80) NOT NULL,
    `tanggalLahir` DATE NOT NULL,
    `alamat` TEXT NOT NULL,
    `namaAyah` VARCHAR(120) NOT NULL,
    `namaIbu` VARCHAR(120) NOT NULL,
    `kelasId` VARCHAR(191) NULL,
    `statusAktif` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Siswa_nis_key`(`nis`),
    UNIQUE INDEX `Siswa_nisn_key`(`nisn`),
    INDEX `Siswa_kelasId_idx`(`kelasId`),
    INDEX `Siswa_nama_idx`(`nama`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `RelasiWaliSiswa` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `siswaId` VARCHAR(191) NOT NULL,
    `hubungan` ENUM('AYAH', 'IBU', 'WALI') NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `RelasiWaliSiswa_siswaId_idx`(`siswaId`),
    UNIQUE INDEX `RelasiWaliSiswa_userId_siswaId_key`(`userId`, `siswaId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `MataPelajaran` (
    `id` VARCHAR(191) NOT NULL,
    `kode` VARCHAR(32) NOT NULL,
    `nama` VARCHAR(120) NOT NULL,
    `jenjang` VARCHAR(16) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `MataPelajaran_kode_key`(`kode`),
    INDEX `MataPelajaran_jenjang_idx`(`jenjang`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `JadwalMapel` (
    `id` VARCHAR(191) NOT NULL,
    `mapelId` VARCHAR(191) NOT NULL,
    `kelasId` VARCHAR(191) NOT NULL,
    `tahunAjaranId` VARCHAR(191) NOT NULL,
    `guruId` VARCHAR(191) NOT NULL,
    `hari` ENUM('SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU') NOT NULL,
    `jamMulai` VARCHAR(5) NOT NULL,
    `jamSelesai` VARCHAR(5) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `JadwalMapel_kelasId_hari_idx`(`kelasId`, `hari`),
    INDEX `JadwalMapel_guruId_hari_idx`(`guruId`, `hari`),
    INDEX `JadwalMapel_tahunAjaranId_idx`(`tahunAjaranId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AuditLog` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NULL,
    `aksi` VARCHAR(32) NOT NULL,
    `entitas` VARCHAR(64) NOT NULL,
    `entitasId` VARCHAR(64) NOT NULL,
    `nilaiSebelum` JSON NULL,
    `nilaiSesudah` JSON NULL,
    `waktu` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `AuditLog_entitas_entitasId_idx`(`entitas`, `entitasId`),
    INDEX `AuditLog_userId_waktu_idx`(`userId`, `waktu`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Kelas` ADD CONSTRAINT `Kelas_tahunAjaranId_fkey` FOREIGN KEY (`tahunAjaranId`) REFERENCES `TahunAjaran`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Kelas` ADD CONSTRAINT `Kelas_waliKelasId_fkey` FOREIGN KEY (`waliKelasId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Siswa` ADD CONSTRAINT `Siswa_kelasId_fkey` FOREIGN KEY (`kelasId`) REFERENCES `Kelas`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RelasiWaliSiswa` ADD CONSTRAINT `RelasiWaliSiswa_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RelasiWaliSiswa` ADD CONSTRAINT `RelasiWaliSiswa_siswaId_fkey` FOREIGN KEY (`siswaId`) REFERENCES `Siswa`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `JadwalMapel` ADD CONSTRAINT `JadwalMapel_mapelId_fkey` FOREIGN KEY (`mapelId`) REFERENCES `MataPelajaran`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `JadwalMapel` ADD CONSTRAINT `JadwalMapel_kelasId_fkey` FOREIGN KEY (`kelasId`) REFERENCES `Kelas`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `JadwalMapel` ADD CONSTRAINT `JadwalMapel_tahunAjaranId_fkey` FOREIGN KEY (`tahunAjaranId`) REFERENCES `TahunAjaran`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `JadwalMapel` ADD CONSTRAINT `JadwalMapel_guruId_fkey` FOREIGN KEY (`guruId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AuditLog` ADD CONSTRAINT `AuditLog_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
