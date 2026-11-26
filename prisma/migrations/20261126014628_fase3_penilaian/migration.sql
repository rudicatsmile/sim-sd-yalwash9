-- CreateTable
CREATE TABLE `BobotNilaiConfig` (
    `id` VARCHAR(191) NOT NULL,
    `tahunAjaranId` VARCHAR(191) NOT NULL,
    `jenjang` VARCHAR(16) NULL,
    `mapelId` VARCHAR(191) NULL,
    `bobotFormatif` INTEGER NOT NULL DEFAULT 25,
    `bobotSumatifHarian` INTEGER NOT NULL DEFAULT 25,
    `bobotSTS` INTEGER NOT NULL DEFAULT 25,
    `bobotSAS` INTEGER NOT NULL DEFAULT 25,
    `modeKomponenKosong` ENUM('ABAIKAN_DAN_RENORMALISASI', 'HITUNG_NOL') NOT NULL DEFAULT 'ABAIKAN_DAN_RENORMALISASI',
    `updatedById` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `BobotNilaiConfig_tahunAjaranId_jenjang_mapelId_idx`(`tahunAjaranId`, `jenjang`, `mapelId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `NilaiFormatif` (
    `id` VARCHAR(191) NOT NULL,
    `siswaId` VARCHAR(191) NOT NULL,
    `mapelId` VARCHAR(191) NOT NULL,
    `tahunAjaranId` VARCHAR(191) NOT NULL,
    `tanggal` DATE NOT NULL,
    `bab` VARCHAR(160) NOT NULL,
    `subbab` VARCHAR(160) NOT NULL,
    `nilai` DECIMAL(5, 2) NOT NULL,
    `guruId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `NilaiFormatif_siswaId_mapelId_tahunAjaranId_idx`(`siswaId`, `mapelId`, `tahunAjaranId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `NilaiSumatifHarian` (
    `id` VARCHAR(191) NOT NULL,
    `siswaId` VARCHAR(191) NOT NULL,
    `mapelId` VARCHAR(191) NOT NULL,
    `tahunAjaranId` VARCHAR(191) NOT NULL,
    `tanggal` DATE NOT NULL,
    `bab` VARCHAR(160) NOT NULL,
    `nilai` DECIMAL(5, 2) NOT NULL,
    `guruId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `NilaiSumatifHarian_siswaId_mapelId_tahunAjaranId_idx`(`siswaId`, `mapelId`, `tahunAjaranId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `NilaiSTS` (
    `id` VARCHAR(191) NOT NULL,
    `siswaId` VARCHAR(191) NOT NULL,
    `mapelId` VARCHAR(191) NOT NULL,
    `tahunAjaranId` VARCHAR(191) NOT NULL,
    `nilai` DECIMAL(5, 2) NOT NULL,
    `guruId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `NilaiSTS_siswaId_mapelId_tahunAjaranId_key`(`siswaId`, `mapelId`, `tahunAjaranId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `NilaiSAS` (
    `id` VARCHAR(191) NOT NULL,
    `siswaId` VARCHAR(191) NOT NULL,
    `mapelId` VARCHAR(191) NOT NULL,
    `tahunAjaranId` VARCHAR(191) NOT NULL,
    `nilai` DECIMAL(5, 2) NOT NULL,
    `guruId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `NilaiSAS_siswaId_mapelId_tahunAjaranId_key`(`siswaId`, `mapelId`, `tahunAjaranId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `NilaiMapel` (
    `id` VARCHAR(191) NOT NULL,
    `siswaId` VARCHAR(191) NOT NULL,
    `mapelId` VARCHAR(191) NOT NULL,
    `tahunAjaranId` VARCHAR(191) NOT NULL,
    `rataFormatif` DECIMAL(5, 2) NULL,
    `rataSumatifHarian` DECIMAL(5, 2) NULL,
    `nilaiSTS` DECIMAL(5, 2) NULL,
    `nilaiSAS` DECIMAL(5, 2) NULL,
    `nilaiAkhir` DECIMAL(5, 2) NOT NULL,
    `bobotDipakaiJson` JSON NOT NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `NilaiMapel_mapelId_tahunAjaranId_idx`(`mapelId`, `tahunAjaranId`),
    UNIQUE INDEX `NilaiMapel_siswaId_mapelId_tahunAjaranId_key`(`siswaId`, `mapelId`, `tahunAjaranId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `BobotNilaiConfig` ADD CONSTRAINT `BobotNilaiConfig_tahunAjaranId_fkey` FOREIGN KEY (`tahunAjaranId`) REFERENCES `TahunAjaran`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `BobotNilaiConfig` ADD CONSTRAINT `BobotNilaiConfig_mapelId_fkey` FOREIGN KEY (`mapelId`) REFERENCES `MataPelajaran`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `BobotNilaiConfig` ADD CONSTRAINT `BobotNilaiConfig_updatedById_fkey` FOREIGN KEY (`updatedById`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `NilaiFormatif` ADD CONSTRAINT `NilaiFormatif_siswaId_fkey` FOREIGN KEY (`siswaId`) REFERENCES `Siswa`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `NilaiFormatif` ADD CONSTRAINT `NilaiFormatif_mapelId_fkey` FOREIGN KEY (`mapelId`) REFERENCES `MataPelajaran`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `NilaiFormatif` ADD CONSTRAINT `NilaiFormatif_tahunAjaranId_fkey` FOREIGN KEY (`tahunAjaranId`) REFERENCES `TahunAjaran`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `NilaiFormatif` ADD CONSTRAINT `NilaiFormatif_guruId_fkey` FOREIGN KEY (`guruId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `NilaiSumatifHarian` ADD CONSTRAINT `NilaiSumatifHarian_siswaId_fkey` FOREIGN KEY (`siswaId`) REFERENCES `Siswa`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `NilaiSumatifHarian` ADD CONSTRAINT `NilaiSumatifHarian_mapelId_fkey` FOREIGN KEY (`mapelId`) REFERENCES `MataPelajaran`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `NilaiSumatifHarian` ADD CONSTRAINT `NilaiSumatifHarian_tahunAjaranId_fkey` FOREIGN KEY (`tahunAjaranId`) REFERENCES `TahunAjaran`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `NilaiSumatifHarian` ADD CONSTRAINT `NilaiSumatifHarian_guruId_fkey` FOREIGN KEY (`guruId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `NilaiSTS` ADD CONSTRAINT `NilaiSTS_siswaId_fkey` FOREIGN KEY (`siswaId`) REFERENCES `Siswa`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `NilaiSTS` ADD CONSTRAINT `NilaiSTS_mapelId_fkey` FOREIGN KEY (`mapelId`) REFERENCES `MataPelajaran`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `NilaiSTS` ADD CONSTRAINT `NilaiSTS_tahunAjaranId_fkey` FOREIGN KEY (`tahunAjaranId`) REFERENCES `TahunAjaran`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `NilaiSTS` ADD CONSTRAINT `NilaiSTS_guruId_fkey` FOREIGN KEY (`guruId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `NilaiSAS` ADD CONSTRAINT `NilaiSAS_siswaId_fkey` FOREIGN KEY (`siswaId`) REFERENCES `Siswa`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `NilaiSAS` ADD CONSTRAINT `NilaiSAS_mapelId_fkey` FOREIGN KEY (`mapelId`) REFERENCES `MataPelajaran`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `NilaiSAS` ADD CONSTRAINT `NilaiSAS_tahunAjaranId_fkey` FOREIGN KEY (`tahunAjaranId`) REFERENCES `TahunAjaran`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `NilaiSAS` ADD CONSTRAINT `NilaiSAS_guruId_fkey` FOREIGN KEY (`guruId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `NilaiMapel` ADD CONSTRAINT `NilaiMapel_siswaId_fkey` FOREIGN KEY (`siswaId`) REFERENCES `Siswa`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `NilaiMapel` ADD CONSTRAINT `NilaiMapel_mapelId_fkey` FOREIGN KEY (`mapelId`) REFERENCES `MataPelajaran`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `NilaiMapel` ADD CONSTRAINT `NilaiMapel_tahunAjaranId_fkey` FOREIGN KEY (`tahunAjaranId`) REFERENCES `TahunAjaran`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
