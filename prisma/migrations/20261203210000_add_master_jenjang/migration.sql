-- CreateTable
CREATE TABLE `Jenjang` (
    `id` VARCHAR(191) NOT NULL,
    `kode` VARCHAR(16) NOT NULL,
    `nama` VARCHAR(64) NOT NULL,
    `urutan` INTEGER NOT NULL DEFAULT 0,
    `isAktif` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `Jenjang_kode_key`(`kode`),
    INDEX `Jenjang_isAktif_urutan_idx`(`isAktif`, `urutan`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
