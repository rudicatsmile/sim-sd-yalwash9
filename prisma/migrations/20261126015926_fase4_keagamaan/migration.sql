-- CreateTable
CREATE TABLE `ReferensiSurat` (
    `id` VARCHAR(191) NOT NULL,
    `nomorSurat` INTEGER NOT NULL,
    `namaSurat` VARCHAR(80) NOT NULL,
    `jumlahAyat` INTEGER NOT NULL,
    `juzTerkait` VARCHAR(32) NOT NULL,

    UNIQUE INDEX `ReferensiSurat_nomorSurat_key`(`nomorSurat`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `KriteriaTahfizConfig` (
    `id` VARCHAR(191) NOT NULL,
    `program` ENUM('SALIHA', 'TAKHOSSUS') NOT NULL,
    `bobotKomponenJson` JSON NOT NULL,
    `nilaiMinimumLulus` DECIMAL(5, 2) NOT NULL,
    `batasMinimumPerKomponen` DECIMAL(5, 2) NULL,
    `updatedById` VARCHAR(191) NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `KriteriaTahfizConfig_program_key`(`program`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SetoranSaliha` (
    `id` VARCHAR(191) NOT NULL,
    `siswaId` VARCHAR(191) NOT NULL,
    `tanggal` DATE NOT NULL,
    `juz` INTEGER NOT NULL,
    `suratId` VARCHAR(191) NOT NULL,
    `ayatMulai` INTEGER NOT NULL,
    `ayatBerhenti` INTEGER NOT NULL,
    `musyrifId` VARCHAR(191) NOT NULL,
    `musyrifNama` VARCHAR(120) NOT NULL,
    `catatan` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `SetoranSaliha_siswaId_tanggal_idx`(`siswaId`, `tanggal`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `UjianTahfizSaliha` (
    `id` VARCHAR(191) NOT NULL,
    `siswaId` VARCHAR(191) NOT NULL,
    `tanggal` DATE NOT NULL,
    `juz` INTEGER NOT NULL,
    `pengujiId` VARCHAR(191) NOT NULL,
    `pengujiNama` VARCHAR(120) NOT NULL,
    `tajwid` DECIMAL(5, 2) NOT NULL,
    `tahfiz` DECIMAL(5, 2) NOT NULL,
    `fashohah` DECIMAL(5, 2) NOT NULL,
    `kelancaran` DECIMAL(5, 2) NOT NULL,
    `nilaiTotal` DECIMAL(5, 2) NOT NULL,
    `statusLulus` ENUM('LULUS', 'TIDAK_LULUS') NOT NULL,
    `kriteriaDipakaiJson` JSON NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `UjianTahfizSaliha_siswaId_tanggal_idx`(`siswaId`, `tanggal`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `NilaiPembelajaranTakhossus` (
    `id` VARCHAR(191) NOT NULL,
    `siswaId` VARCHAR(191) NOT NULL,
    `tanggal` DATE NOT NULL,
    `formatifHarian` DECIMAL(5, 2) NOT NULL,
    `sumatifHarian` DECIMAL(5, 2) NOT NULL,
    `progresBacaan` DECIMAL(5, 2) NOT NULL,
    `nilaiTotalPembelajaran` DECIMAL(5, 2) NOT NULL,
    `pengajarId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `NilaiPembelajaranTakhossus_siswaId_tanggal_idx`(`siswaId`, `tanggal`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `UjianTakhossus` (
    `id` VARCHAR(191) NOT NULL,
    `siswaId` VARCHAR(191) NOT NULL,
    `tanggal` DATE NOT NULL,
    `hafalanSurat` DECIMAL(5, 2) NOT NULL,
    `hafalanDoa` DECIMAL(5, 2) NOT NULL,
    `materiTakhossus` DECIMAL(5, 2) NOT NULL,
    `nilaiTotal` DECIMAL(5, 2) NOT NULL,
    `statusLulus` ENUM('LULUS', 'TIDAK_LULUS') NOT NULL,
    `pengujiId` VARCHAR(191) NOT NULL,
    `kriteriaDipakaiJson` JSON NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `UjianTakhossus_siswaId_tanggal_idx`(`siswaId`, `tanggal`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `KriteriaTahfizConfig` ADD CONSTRAINT `KriteriaTahfizConfig_updatedById_fkey` FOREIGN KEY (`updatedById`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SetoranSaliha` ADD CONSTRAINT `SetoranSaliha_siswaId_fkey` FOREIGN KEY (`siswaId`) REFERENCES `Siswa`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SetoranSaliha` ADD CONSTRAINT `SetoranSaliha_suratId_fkey` FOREIGN KEY (`suratId`) REFERENCES `ReferensiSurat`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SetoranSaliha` ADD CONSTRAINT `SetoranSaliha_musyrifId_fkey` FOREIGN KEY (`musyrifId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `UjianTahfizSaliha` ADD CONSTRAINT `UjianTahfizSaliha_siswaId_fkey` FOREIGN KEY (`siswaId`) REFERENCES `Siswa`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `UjianTahfizSaliha` ADD CONSTRAINT `UjianTahfizSaliha_pengujiId_fkey` FOREIGN KEY (`pengujiId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `NilaiPembelajaranTakhossus` ADD CONSTRAINT `NilaiPembelajaranTakhossus_siswaId_fkey` FOREIGN KEY (`siswaId`) REFERENCES `Siswa`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `NilaiPembelajaranTakhossus` ADD CONSTRAINT `NilaiPembelajaranTakhossus_pengajarId_fkey` FOREIGN KEY (`pengajarId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `UjianTakhossus` ADD CONSTRAINT `UjianTakhossus_siswaId_fkey` FOREIGN KEY (`siswaId`) REFERENCES `Siswa`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `UjianTakhossus` ADD CONSTRAINT `UjianTakhossus_pengujiId_fkey` FOREIGN KEY (`pengujiId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
