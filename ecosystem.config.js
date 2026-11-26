module.exports = {
  apps: [
    {
      name: "sim-yalwash9",
      script: "./server.js",
      cwd: "/home/CPANEL_USERNAME/sim-yalwash9",
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: "400M",
      env: {
        NODE_ENV: "production",
        PORT: 3001,
      },
      error_file: "./logs/app-error.log",
      out_file: "./logs/app-out.log",
      log_date_format: "YYYY-MM-DD HH:mm:ss",
    },
    // Worker WhatsApp — aktifkan nanti saat Redis sudah siap
    // {
    //   name: "sim-yalwash9-worker",
    //   script: "./node_modules/.bin/tsx",
    //   args: "src/workers/whatsapp.worker.ts",
    //   cwd: "/home/CPANEL_USERNAME/sim-yalwash9",
    //   instances: 1,
    //   autorestart: true,
    //   watch: false,
    //   max_memory_restart: "200M",
    //   env: {
    //     NODE_ENV: "production",
    //   },
    //   error_file: "./logs/worker-error.log",
    //   out_file: "./logs/worker-out.log",
    //   log_date_format: "YYYY-MM-DD HH:mm:ss",
    // },
  ],
};
