/**
 * scripts/build-cpanel.js
 * Skrip otomatis untuk build Next.js Standalone dan mengompresnya menjadi ZIP
 * siap upload ke folder root aplikasi cPanel (misal: /home/u1728107/public_html/portal-sd).
 */
const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const archiver = require("archiver");

const ROOT_DIR = path.resolve(__dirname, "..");
const STANDALONE_DIR = path.join(ROOT_DIR, ".next", "standalone");
const ZIP_NAME = "sim-yalwash9-cpanel.zip";
const ZIP_PATH = path.join(ROOT_DIR, ZIP_NAME);

function log(step, msg) {
  console.log(`\x1b[36m[${step}]\x1b[0m ${msg}`);
}

function run(command, desc, extraEnv = {}) {
  log("RUN", `${desc} (${command})`);
  execSync(command, {
    cwd: ROOT_DIR,
    stdio: "inherit",
    env: { ...process.env, ...extraEnv },
  });
}

function copyRecursiveSync(src, dest) {
  const exists = fs.existsSync(src);
  const stats = exists && fs.statSync(src);
  const isDirectory = exists && stats.isDirectory();
  if (isDirectory) {
    if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
    fs.readdirSync(src).forEach((childItemName) => {
      copyRecursiveSync(path.join(src, childItemName), path.join(dest, childItemName));
    });
  } else if (exists) {
    const parent = path.dirname(dest);
    if (!fs.existsSync(parent)) fs.mkdirSync(parent, { recursive: true });
    fs.copyFileSync(src, dest);
  }
}

async function createZip() {
  return new Promise((resolve, reject) => {
    log("ZIP", `Mengompresi folder standalone ke ${ZIP_NAME}...`);
    if (fs.existsSync(ZIP_PATH)) {
      fs.unlinkSync(ZIP_PATH);
    }

    const output = fs.createWriteStream(ZIP_PATH);
    const archive = archiver("zip", { zlib: { level: 9 } });

    output.on("close", () => {
      const sizeMB = (archive.pointer() / (1024 * 1024)).toFixed(2);
      log("DONE", `File ZIP berhasil dibuat: ${ZIP_NAME} (${sizeMB} MB)`);
      resolve();
    });

    archive.on("error", (err) => reject(err));
    archive.pipe(output);

    // Tambahkan seluruh isi folder .next/standalone ke root zip
    archive.directory(STANDALONE_DIR, false);
    archive.finalize();
  });
}

async function main() {
  const startTime = Date.now();
  console.log("\n=======================================================");
  console.log("   BUILD & PACKAGING CPANEL (NEXT.JS STANDALONE)");
  console.log("=======================================================\n");

  try {
    // 1. Prisma Generate (memastikan binaryTarget Linux/cPanel ter-generate)
    try {
      log("1/5", "Generate Prisma Client & Binary Engines...");
      run("npx prisma generate", "Prisma Generate");
    } catch (e) {
      console.warn("Info: Prisma generate dilewati karena client sudah terpasang.");
      try {
        fs.copyFileSync(
          path.join(ROOT_DIR, "prisma", "schema.prisma"),
          path.join(ROOT_DIR, "node_modules", ".prisma", "client", "schema.prisma")
        );
      } catch {}
    }

    // 2. Next.js Build
    log("2/5", "Build Next.js Standalone Production...");
    const nextDir = path.join(ROOT_DIR, ".next");
    if (fs.existsSync(nextDir)) {
      log("CLEAN", "Membersihkan cache build sebelumnya (.next)...");
      try {
        fs.rmSync(nextDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
      } catch {
        try {
          execSync("powershell -Command Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue", { cwd: ROOT_DIR });
        } catch {
          console.warn("Peringatan: Gagal menghapus sebagian cache .next.");
        }
      }
    }

    // Siapkan .env produksi sementara agar Webpack meng-inline domain resmi HTTPS
    const envFile = path.join(ROOT_DIR, ".env");
    const envBackup = path.join(ROOT_DIR, ".env.local.backup");
    let hasEnvBackup = false;
    if (fs.existsSync(envFile)) {
      fs.copyFileSync(envFile, envBackup);
      hasEnvBackup = true;
      let envContent = fs.readFileSync(envFile, "utf8");
      envContent = envContent.replace(/NEXT_PUBLIC_APP_URL=.*/g, 'NEXT_PUBLIC_APP_URL="https://portal-sd.yalwash9.org"');
      if (!envContent.includes("NODE_ENV")) {
        envContent += '\nNODE_ENV="production"\n';
      } else {
        envContent = envContent.replace(/NODE_ENV=.*/g, 'NODE_ENV="production"');
      }
      fs.writeFileSync(envFile, envContent, "utf8");
    }

    try {
      run("npm run build", "Next.js Build", {
        NODE_ENV: "production",
        NEXT_PUBLIC_APP_URL: "https://portal-sd.yalwash9.org",
      });
    } finally {
      // Kembalikan .env lokal
      if (hasEnvBackup && fs.existsSync(envBackup)) {
        fs.copyFileSync(envBackup, envFile);
        fs.unlinkSync(envBackup);
      }
    }

    if (!fs.existsSync(STANDALONE_DIR)) {
      throw new Error(
        `Folder standalone tidak ditemukan di ${STANDALONE_DIR}. Pastikan output: 'standalone' ada di next.config.ts.`
      );
    }

    // 3. Salin Static Assets & Public
    log("3/5", "Menyalin file static assets dan public...");
    const staticSrc = path.join(ROOT_DIR, ".next", "static");
    const staticDest = path.join(STANDALONE_DIR, ".next", "static");
    copyRecursiveSync(staticSrc, staticDest);

    const publicSrc = path.join(ROOT_DIR, "public");
    const publicDest = path.join(STANDALONE_DIR, "public");
    if (fs.existsSync(publicSrc)) {
      copyRecursiveSync(publicSrc, publicDest);
    }

    // 4. Salin Prisma, Script Seed & Config
    log("4/5", "Menyiapkan file database & konfigurasi server...");
    const prismaDest = path.join(STANDALONE_DIR, "prisma");
    copyRecursiveSync(path.join(ROOT_DIR, "prisma"), prismaDest);

    // Bundle seed.ts -> seed.js agar bisa dieksekusi dengan node biasa di cPanel
    try {
      run(
        "npx esbuild prisma/seed.ts --bundle --platform=node --target=node20 --outfile=.next/standalone/prisma/seed.js --external:@prisma/client",
        "Bundle Seed Script"
      );
    } catch {
      console.warn("Peringatan: Gagal bundling prisma/seed.ts, melewati langkah ini.");
    }

    // Generate SQL dump jika diperlukan
    try {
      run(
        "npx prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script > .next/standalone/prisma/schema-production.sql",
        "Generate SQL Dump"
      );
    } catch {
      console.warn("Peringatan: Gagal generate schema-production.sql, melewati langkah ini.");
    }

    // Folder uploads
    const uploadsDir = path.join(STANDALONE_DIR, "storage", "uploads");
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    // Pastikan .env lokal TIDAK ikut ter-bundle (agar kredensial server aman)
    const envStandalone = path.join(STANDALONE_DIR, ".env");
    if (fs.existsSync(envStandalone)) {
      fs.unlinkSync(envStandalone);
    }

    // Salin file pendukung
    const envExampleSrc = path.join(ROOT_DIR, ".env.production.example");
    if (fs.existsSync(envExampleSrc)) {
      fs.copyFileSync(envExampleSrc, path.join(STANDALONE_DIR, ".env.example"));
    }

    const ecosystemSrc = path.join(ROOT_DIR, "ecosystem.config.js");
    if (fs.existsSync(ecosystemSrc)) {
      fs.copyFileSync(ecosystemSrc, path.join(STANDALONE_DIR, "ecosystem.config.js"));
    }

    // Suntikkan .env loader otomatis ke server.js standalone agar Phusion Passenger memuat .env
    const standaloneServerJs = path.join(STANDALONE_DIR, "server.js");
    if (fs.existsSync(standaloneServerJs)) {
      const originalServerContent = fs.readFileSync(standaloneServerJs, "utf8");
      const envLoaderCode = `// [CPANEL ENV LOADER] Membaca .env otomatis saat startup Phusion Passenger
try {
  const _fs = require('fs');
  const _path = require('path');
  const _envFile = _path.join(__dirname, '.env');
  if (_fs.existsSync(_envFile)) {
    const _lines = _fs.readFileSync(_envFile, 'utf8').split(/\\r?\\n/);
    for (const _l of _lines) {
      const _t = _l.trim();
      if (_t && !_t.startsWith('#') && _t.includes('=')) {
        const _idx = _t.indexOf('=');
        const _k = _t.slice(0, _idx).trim();
        let _v = _t.slice(_idx + 1).trim();
        if ((_v.startsWith('"') && _v.endsWith('"')) || (_v.startsWith("'") && _v.endsWith("'"))) {
          _v = _v.slice(1, -1);
        }
        if (_k !== 'PORT' && _k !== 'NODE_ENV') {
          process.env[_k] = _v;
        }
      }
    }
    console.log('[ENV] .env dimuat. SESSION_SECRET:', process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16 ? 'OK' : 'INVALID/MISSING');
  }
} catch (_e) {
  console.warn('Warning: Gagal parsing .env di server.js:', _e.message);
}\n\n`;
      fs.writeFileSync(standaloneServerJs, envLoaderCode + originalServerContent, "utf8");
      log("PATCH", "Berhasil menyematkan .env loader otomatis ke server.js standalone.");
    }

    // 5. Kompresi ke ZIP
    log("5/5", "Membuat arsip ZIP siap upload...");
    await createZip();

    const duration = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log("\n=======================================================");
    console.log(`   SUKSES! Paket cPanel siap dalam ${duration} detik.`);
    console.log(`   Lokasi File: ${ZIP_PATH}`);
    console.log("=======================================================\n");
    console.log("Panduan Singkat Upload ke cPanel:");
    console.log("1. Buka File Manager cPanel -> masuk ke folder root aplikasi cPanel.");
    console.log(`2. Upload file '${ZIP_NAME}' lalu Extract.`);
    console.log("3. Buka menu 'Setup Node.js App' di cPanel -> Klik tombol 'Restart'.\n");
  } catch (error) {
    console.error("\n\x1b[31m[ERROR]\x1b[0m Proses build cPanel gagal:", error.message);
    process.exit(1);
  }
}

main();
