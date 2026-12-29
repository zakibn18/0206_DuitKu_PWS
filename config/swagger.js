const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'DuitKu REST API',
    version: '1.0.0',
    description:
      'Dokumentasi resmi REST API DuitKu (Personal Finance Management System) untuk pengelolaan keuangan pribadi, dompet, kategori, transaksi atomik, anggaran bulanan, target tabungan, dan panel admin.',
  },
  servers: [
    {
      url: '/',
      description: 'Current server (otomatis menyesuaikan localhost / Vercel)',
    },
    {
      url: 'http://localhost:5000',
      description: 'Local development server',
    },
  ],
  tags: [
    { name: 'Health', description: 'Pemeriksaan status server API' },
    { name: 'Auth', description: 'Registrasi, login, dan pembaruan JWT token' },
    { name: 'Wallets', description: 'CRUDS dompet/sumber dana milik pengguna' },
    { name: 'Categories', description: 'CRUDS kategori default global dan kategori kustom pengguna' },
    { name: 'Transactions', description: 'CRUDS transaksi pemasukan/pengeluaran (saldo atomik)' },
    { name: 'Budgets', description: 'CRUDS anggaran bulanan per kategori pengeluaran' },
    { name: 'Savings Goals', description: 'CRUDS target tabungan dan pencatatan setoran progres' },
    { name: 'Admin', description: 'Statistik sistem, kategori default global, dan status akun pengguna (khusus role admin)' },
    { name: 'Chatbot', description: 'Asisten keuangan cerdas berbasis data DuitKu milik pengguna' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Masukkan access_token JWT dari response /api/auth/login (tanpa prefix Bearer).',
      },
    },
    schemas: {
      ErrorResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          message: { type: 'string', example: 'Pesan kesalahan.' },
        },
      },
      SuccessMessage: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string', example: 'Operasi berhasil.' },
        },
      },
      User: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          name: { type: 'string', example: 'Zaky Ibnu Sofyan' },
          email: { type: 'string', format: 'email', example: 'zaky@example.com' },
          role: { type: 'string', enum: ['user', 'admin'], example: 'user' },
          is_active: { type: 'boolean', example: true },
          created_at: { type: 'string', format: 'date-time' },
          updated_at: { type: 'string', format: 'date-time' },
        },
      },
      Wallet: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          user_id: { type: 'string', format: 'uuid' },
          name: { type: 'string', example: 'Rekening BCA' },
          type: { type: 'string', enum: ['Tunai', 'Bank', 'E-Wallet', 'Lainnya'], example: 'Bank' },
          balance: { type: 'number', example: 2500000 },
          created_at: { type: 'string', format: 'date-time' },
          updated_at: { type: 'string', format: 'date-time' },
        },
      },
      Category: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          user_id: { type: 'string', format: 'uuid', nullable: true },
          is_default: { type: 'boolean', example: false },
          name: { type: 'string', example: 'Makanan & Minuman' },
          type: { type: 'string', enum: ['income', 'expense'], example: 'expense' },
          icon: { type: 'string', example: 'restaurant' },
          color: { type: 'string', example: '#E65100' },
          created_at: { type: 'string', format: 'date-time' },
          updated_at: { type: 'string', format: 'date-time' },
        },
      },
      Transaction: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          user_id: { type: 'string', format: 'uuid' },
          wallet_id: { type: 'string', format: 'uuid' },
          wallet_name: { type: 'string', example: 'Rekening BCA' },
          wallet_type: { type: 'string', example: 'Bank' },
          category_id: { type: 'string', format: 'uuid' },
          category_name: { type: 'string', example: 'Makanan & Minuman' },
          category_icon: { type: 'string', example: 'restaurant' },
          category_color: { type: 'string', example: '#E65100' },
          type: { type: 'string', enum: ['income', 'expense'], example: 'expense' },
          amount: { type: 'number', example: 50000 },
          transaction_date: { type: 'string', format: 'date', example: '2026-12-27' },
          note: { type: 'string', nullable: true, example: 'Makan siang' },
          created_at: { type: 'string', format: 'date-time' },
          updated_at: { type: 'string', format: 'date-time' },
        },
      },
      Budget: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          user_id: { type: 'string', format: 'uuid' },
          category_id: { type: 'string', format: 'uuid' },
          category_name: { type: 'string', example: 'Makanan & Minuman' },
          category_icon: { type: 'string', example: 'restaurant' },
          category_color: { type: 'string', example: '#E65100' },
          month: { type: 'integer', minimum: 1, maximum: 12, example: 12 },
          year: { type: 'integer', minimum: 2000, example: 2026 },
          amount_limit: { type: 'number', example: 1000000 },
          spent: { type: 'number', example: 450000 },
          remaining: { type: 'number', example: 550000 },
          percentage: { type: 'number', example: 45 },
          status: { type: 'string', enum: ['safe', 'warning', 'danger'], example: 'safe' },
          created_at: { type: 'string', format: 'date-time' },
          updated_at: { type: 'string', format: 'date-time' },
        },
      },
      SavingsGoal: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          user_id: { type: 'string', format: 'uuid' },
          name: { type: 'string', example: 'Beli Laptop Baru' },
          target_amount: { type: 'number', example: 15000000 },
          current_amount: { type: 'number', example: 3500000 },
          remaining: { type: 'number', example: 11500000 },
          percentage: { type: 'number', example: 23.33 },
          deadline: { type: 'string', format: 'date', example: '2027-06-30' },
          created_at: { type: 'string', format: 'date-time' },
          updated_at: { type: 'string', format: 'date-time' },
        },
      },
      AdminStats: {
        type: 'object',
        properties: {
          total_users: { type: 'integer', example: 12 },
          active_users: { type: 'integer', example: 10 },
          inactive_users: { type: 'integer', example: 2 },
          total_default_categories: { type: 'integer', example: 13 },
        },
      },
    },
    parameters: {
      UuidId: {
        name: 'id',
        in: 'path',
        required: true,
        schema: { type: 'string', format: 'uuid' },
        description: 'UUID resource',
      },
    },
    responses: {
      BadRequest: {
        description: 'Input tidak valid',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
      },
      Unauthorized: {
        description: 'Token tidak ada, tidak valid, atau kedaluwarsa',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
      },
      Forbidden: {
        description: 'Akses ditolak (role tidak sesuai / akun nonaktif)',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
      },
      NotFound: {
        description: 'Resource tidak ditemukan',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
      },
      Conflict: {
        description: 'Konflik data (duplikasi atau masih berelasi)',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
      },
    },
  },
  paths: {
    '/api/health': {
      get: {
        tags: ['Health'],
        summary: 'Cek status server API',
        responses: {
          200: {
            description: 'Server berjalan normal',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/SuccessMessage' },
              },
            },
          },
        },
      },
    },
    '/api/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Registrasi akun pengguna baru',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'email', 'password'],
                properties: {
                  name: { type: 'string', maxLength: 100, example: 'Budi Santoso' },
                  email: { type: 'string', format: 'email', example: 'budi@example.com' },
                  password: { type: 'string', minLength: 6, example: 'rahasia123' },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: 'Registrasi berhasil',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string' },
                    data: {
                      type: 'object',
                      properties: { user: { $ref: '#/components/schemas/User' } },
                    },
                  },
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          409: { $ref: '#/components/responses/Conflict' },
        },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Login dan dapatkan JWT access_token & refresh_token',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', format: 'email', example: 'budi@example.com' },
                  password: { type: 'string', example: 'rahasia123' },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Login berhasil',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string' },
                    data: {
                      type: 'object',
                      properties: {
                        access_token: { type: 'string' },
                        refresh_token: { type: 'string' },
                        user: { $ref: '#/components/schemas/User' },
                      },
                    },
                  },
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
          403: { $ref: '#/components/responses/Forbidden' },
        },
      },
    },
    '/api/auth/refresh': {
      post: {
        tags: ['Auth'],
        summary: 'Perbarui access_token menggunakan refresh_token',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['refresh_token'],
                properties: {
                  refresh_token: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Access token berhasil diperbarui',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string' },
                    data: {
                      type: 'object',
                      properties: { access_token: { type: 'string' } },
                    },
                  },
                },
              },
            },
          },
          401: { $ref: '#/components/responses/Unauthorized' },
          403: { $ref: '#/components/responses/Forbidden' },
        },
      },
    },
    '/api/wallets': {
      get: {
        tags: ['Wallets'],
        summary: 'Daftar seluruh dompet pengguna',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Cari berdasarkan nama dompet' },
        ],
        responses: {
          200: {
            description: 'Daftar dompet berhasil diambil',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: {
                      type: 'object',
                      properties: {
                        wallets: { type: 'array', items: { $ref: '#/components/schemas/Wallet' } },
                        total_balance: { type: 'number', example: 2500000 },
                      },
                    },
                  },
                },
              },
            },
          },
          401: { $ref: '#/components/responses/Unauthorized' },
        },
      },
      post: {
        tags: ['Wallets'],
        summary: 'Tambah dompet baru',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'type'],
                properties: {
                  name: { type: 'string', maxLength: 50, example: 'GoPay' },
                  type: { type: 'string', enum: ['Tunai', 'Bank', 'E-Wallet', 'Lainnya'], example: 'E-Wallet' },
                  balance: { type: 'number', minimum: 0, example: 500000 },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: 'Dompet berhasil ditambahkan',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string' },
                    data: { type: 'object', properties: { wallet: { $ref: '#/components/schemas/Wallet' } } },
                  },
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
        },
      },
    },
    '/api/wallets/{id}': {
      get: {
        tags: ['Wallets'],
        summary: 'Detail dompet berdasarkan ID',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/UuidId' }],
        responses: {
          200: {
            description: 'Detail dompet',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: { type: 'object', properties: { wallet: { $ref: '#/components/schemas/Wallet' } } },
                  },
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
      put: {
        tags: ['Wallets'],
        summary: 'Perbarui dompet',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/UuidId' }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  name: { type: 'string', maxLength: 50, example: 'GoPay Utama' },
                  type: { type: 'string', enum: ['Tunai', 'Bank', 'E-Wallet', 'Lainnya'] },
                  balance: { type: 'number', minimum: 0 },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Dompet berhasil diperbarui',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string' },
                    data: { type: 'object', properties: { wallet: { $ref: '#/components/schemas/Wallet' } } },
                  },
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
      delete: {
        tags: ['Wallets'],
        summary: 'Hapus dompet',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/UuidId' }],
        responses: {
          200: {
            description: 'Dompet berhasil dihapus',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/SuccessMessage' } } },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
          404: { $ref: '#/components/responses/NotFound' },
          409: { $ref: '#/components/responses/Conflict' },
        },
      },
    },
    '/api/categories': {
      get: {
        tags: ['Categories'],
        summary: 'Daftar kategori default global dan kategori kustom pengguna',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'type', in: 'query', schema: { type: 'string', enum: ['income', 'expense'] } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
        ],
        responses: {
          200: {
            description: 'Daftar kategori',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: {
                      type: 'object',
                      properties: {
                        categories: { type: 'array', items: { $ref: '#/components/schemas/Category' } },
                      },
                    },
                  },
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
        },
      },
      post: {
        tags: ['Categories'],
        summary: 'Tambah kategori kustom pengguna',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'type'],
                properties: {
                  name: { type: 'string', maxLength: 50, example: 'Kopi' },
                  type: { type: 'string', enum: ['income', 'expense'], example: 'expense' },
                  icon: { type: 'string', example: 'local_cafe' },
                  color: { type: 'string', example: '#6D4C41' },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: 'Kategori kustom berhasil ditambahkan',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string' },
                    data: { type: 'object', properties: { category: { $ref: '#/components/schemas/Category' } } },
                  },
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
        },
      },
    },
    '/api/categories/{id}': {
      get: {
        tags: ['Categories'],
        summary: 'Detail kategori berdasarkan ID',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/UuidId' }],
        responses: {
          200: {
            description: 'Detail kategori',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: { type: 'object', properties: { category: { $ref: '#/components/schemas/Category' } } },
                  },
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
      put: {
        tags: ['Categories'],
        summary: 'Perbarui kategori kustom milik pengguna',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/UuidId' }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  name: { type: 'string', maxLength: 50 },
                  type: { type: 'string', enum: ['income', 'expense'] },
                  icon: { type: 'string' },
                  color: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Kategori berhasil diperbarui',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string' },
                    data: { type: 'object', properties: { category: { $ref: '#/components/schemas/Category' } } },
                  },
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
          403: { $ref: '#/components/responses/Forbidden' },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
      delete: {
        tags: ['Categories'],
        summary: 'Hapus kategori kustom milik pengguna',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/UuidId' }],
        responses: {
          200: {
            description: 'Kategori berhasil dihapus',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/SuccessMessage' } } },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
          403: { $ref: '#/components/responses/Forbidden' },
          404: { $ref: '#/components/responses/NotFound' },
          409: { $ref: '#/components/responses/Conflict' },
        },
      },
    },
    '/api/transactions': {
      get: {
        tags: ['Transactions'],
        summary: 'Daftar transaksi pengguna dengan filter dan pencarian',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'month', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 12 } },
          { name: 'year', in: 'query', schema: { type: 'integer', minimum: 2000 } },
          { name: 'type', in: 'query', schema: { type: 'string', enum: ['income', 'expense'] } },
          { name: 'wallet_id', in: 'query', schema: { type: 'string', format: 'uuid' } },
          { name: 'category_id', in: 'query', schema: { type: 'string', format: 'uuid' } },
          { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Cari catatan atau nama kategori' },
        ],
        responses: {
          200: {
            description: 'Daftar transaksi',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: {
                      type: 'object',
                      properties: {
                        transactions: { type: 'array', items: { $ref: '#/components/schemas/Transaction' } },
                      },
                    },
                  },
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
        },
      },
      post: {
        tags: ['Transactions'],
        summary: 'Catat transaksi baru (otomatis memperbarui saldo dompet secara atomik)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['wallet_id', 'category_id', 'type', 'amount', 'transaction_date'],
                properties: {
                  wallet_id: { type: 'string', format: 'uuid' },
                  category_id: { type: 'string', format: 'uuid' },
                  type: { type: 'string', enum: ['income', 'expense'], example: 'expense' },
                  amount: { type: 'number', minimum: 0.01, example: 50000 },
                  transaction_date: { type: 'string', format: 'date', example: '2026-12-27' },
                  note: { type: 'string', nullable: true, example: 'Makan siang' },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: 'Transaksi berhasil dicatat',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string' },
                    data: {
                      type: 'object',
                      properties: { transaction: { $ref: '#/components/schemas/Transaction' } },
                    },
                  },
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
    },
    '/api/transactions/{id}': {
      get: {
        tags: ['Transactions'],
        summary: 'Detail transaksi berdasarkan ID',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/UuidId' }],
        responses: {
          200: {
            description: 'Detail transaksi',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: {
                      type: 'object',
                      properties: { transaction: { $ref: '#/components/schemas/Transaction' } },
                    },
                  },
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
      put: {
        tags: ['Transactions'],
        summary: 'Perbarui transaksi (menyesuaikan saldo dompet secara atomik)',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/UuidId' }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  wallet_id: { type: 'string', format: 'uuid' },
                  category_id: { type: 'string', format: 'uuid' },
                  type: { type: 'string', enum: ['income', 'expense'] },
                  amount: { type: 'number', minimum: 0.01 },
                  transaction_date: { type: 'string', format: 'date' },
                  note: { type: 'string', nullable: true },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Transaksi berhasil diperbarui',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string' },
                    data: {
                      type: 'object',
                      properties: { transaction: { $ref: '#/components/schemas/Transaction' } },
                    },
                  },
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
      delete: {
        tags: ['Transactions'],
        summary: 'Hapus transaksi (memulihkan saldo dompet secara atomik)',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/UuidId' }],
        responses: {
          200: {
            description: 'Transaksi berhasil dihapus',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/SuccessMessage' } } },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
    },
    '/api/budgets': {
      get: {
        tags: ['Budgets'],
        summary: 'Daftar anggaran bulanan beserta realisasi dan persentase',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'month', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 12 } },
          { name: 'year', in: 'query', schema: { type: 'integer', minimum: 2000 } },
          { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Cari berdasarkan nama kategori' },
        ],
        responses: {
          200: {
            description: 'Daftar anggaran',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: {
                      type: 'object',
                      properties: {
                        budgets: { type: 'array', items: { $ref: '#/components/schemas/Budget' } },
                      },
                    },
                  },
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
        },
      },
      post: {
        tags: ['Budgets'],
        summary: 'Buat anggaran bulanan baru untuk kategori pengeluaran',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['category_id', 'month', 'year', 'amount_limit'],
                properties: {
                  category_id: { type: 'string', format: 'uuid' },
                  month: { type: 'integer', minimum: 1, maximum: 12, example: 12 },
                  year: { type: 'integer', minimum: 2000, example: 2026 },
                  amount_limit: { type: 'number', minimum: 0.01, example: 1000000 },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: 'Anggaran berhasil ditambahkan',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string' },
                    data: { type: 'object', properties: { budget: { $ref: '#/components/schemas/Budget' } } },
                  },
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
          404: { $ref: '#/components/responses/NotFound' },
          409: { $ref: '#/components/responses/Conflict' },
        },
      },
    },
    '/api/budgets/{id}': {
      get: {
        tags: ['Budgets'],
        summary: 'Detail anggaran berdasarkan ID',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/UuidId' }],
        responses: {
          200: {
            description: 'Detail anggaran',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: { type: 'object', properties: { budget: { $ref: '#/components/schemas/Budget' } } },
                  },
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
      put: {
        tags: ['Budgets'],
        summary: 'Perbarui batas nominal anggaran',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/UuidId' }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['amount_limit'],
                properties: {
                  amount_limit: { type: 'number', minimum: 0.01, example: 1500000 },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Anggaran berhasil diperbarui',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string' },
                    data: { type: 'object', properties: { budget: { $ref: '#/components/schemas/Budget' } } },
                  },
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
      delete: {
        tags: ['Budgets'],
        summary: 'Hapus anggaran bulanan',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/UuidId' }],
        responses: {
          200: {
            description: 'Anggaran berhasil dihapus',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/SuccessMessage' } } },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
    },
    '/api/savings-goals': {
      get: {
        tags: ['Savings Goals'],
        summary: 'Daftar target tabungan pengguna',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'search', in: 'query', schema: { type: 'string' } },
        ],
        responses: {
          200: {
            description: 'Daftar target tabungan',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: {
                      type: 'object',
                      properties: {
                        savings_goals: { type: 'array', items: { $ref: '#/components/schemas/SavingsGoal' } },
                      },
                    },
                  },
                },
              },
            },
          },
          401: { $ref: '#/components/responses/Unauthorized' },
        },
      },
      post: {
        tags: ['Savings Goals'],
        summary: 'Tambah target tabungan baru',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'target_amount', 'deadline'],
                properties: {
                  name: { type: 'string', maxLength: 100, example: 'Dana Darurat' },
                  target_amount: { type: 'number', minimum: 0.01, example: 10000000 },
                  current_amount: { type: 'number', minimum: 0, example: 1000000 },
                  deadline: { type: 'string', format: 'date', example: '2027-12-31' },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: 'Target tabungan berhasil ditambahkan',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string' },
                    data: {
                      type: 'object',
                      properties: { savings_goal: { $ref: '#/components/schemas/SavingsGoal' } },
                    },
                  },
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
        },
      },
    },
    '/api/savings-goals/{id}': {
      get: {
        tags: ['Savings Goals'],
        summary: 'Detail target tabungan berdasarkan ID',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/UuidId' }],
        responses: {
          200: {
            description: 'Detail target tabungan',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: {
                      type: 'object',
                      properties: { savings_goal: { $ref: '#/components/schemas/SavingsGoal' } },
                    },
                  },
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
      put: {
        tags: ['Savings Goals'],
        summary: 'Perbarui target tabungan',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/UuidId' }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  name: { type: 'string', maxLength: 100 },
                  target_amount: { type: 'number', minimum: 0.01 },
                  current_amount: { type: 'number', minimum: 0 },
                  deadline: { type: 'string', format: 'date' },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Target tabungan berhasil diperbarui',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string' },
                    data: {
                      type: 'object',
                      properties: { savings_goal: { $ref: '#/components/schemas/SavingsGoal' } },
                    },
                  },
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
      delete: {
        tags: ['Savings Goals'],
        summary: 'Hapus target tabungan',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/UuidId' }],
        responses: {
          200: {
            description: 'Target tabungan berhasil dihapus',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/SuccessMessage' } } },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
    },
    '/api/savings-goals/{id}/deposit': {
      patch: {
        tags: ['Savings Goals'],
        summary: 'Catat setoran progres tabungan (terpisah dari saldo dompet)',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/UuidId' }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['amount'],
                properties: {
                  amount: { type: 'number', minimum: 0.01, example: 250000 },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Setoran berhasil ditambahkan',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string' },
                    data: {
                      type: 'object',
                      properties: { savings_goal: { $ref: '#/components/schemas/SavingsGoal' } },
                    },
                  },
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
    },
    '/api/admin/stats': {
      get: {
        tags: ['Admin'],
        summary: 'Statistik sistem (khusus Admin)',
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: 'Statistik sistem',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: { $ref: '#/components/schemas/AdminStats' },
                  },
                },
              },
            },
          },
          401: { $ref: '#/components/responses/Unauthorized' },
          403: { $ref: '#/components/responses/Forbidden' },
        },
      },
    },
    '/api/admin/categories': {
      get: {
        tags: ['Admin'],
        summary: 'Daftar kategori default global (khusus Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'type', in: 'query', schema: { type: 'string', enum: ['income', 'expense'] } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
        ],
        responses: {
          200: {
            description: 'Daftar kategori default',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: {
                      type: 'object',
                      properties: {
                        categories: { type: 'array', items: { $ref: '#/components/schemas/Category' } },
                      },
                    },
                  },
                },
              },
            },
          },
          401: { $ref: '#/components/responses/Unauthorized' },
          403: { $ref: '#/components/responses/Forbidden' },
        },
      },
      post: {
        tags: ['Admin'],
        summary: 'Tambah kategori default global (khusus Admin)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'type'],
                properties: {
                  name: { type: 'string', maxLength: 50, example: 'Donasi' },
                  type: { type: 'string', enum: ['income', 'expense'], example: 'expense' },
                  icon: { type: 'string', example: 'volunteer_activism' },
                  color: { type: 'string', example: '#00897B' },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: 'Kategori default berhasil ditambahkan',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string' },
                    data: { type: 'object', properties: { category: { $ref: '#/components/schemas/Category' } } },
                  },
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
          403: { $ref: '#/components/responses/Forbidden' },
          409: { $ref: '#/components/responses/Conflict' },
        },
      },
    },
    '/api/admin/categories/{id}': {
      get: {
        tags: ['Admin'],
        summary: 'Detail kategori default berdasarkan ID (khusus Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/UuidId' }],
        responses: {
          200: {
            description: 'Detail kategori default',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: { type: 'object', properties: { category: { $ref: '#/components/schemas/Category' } } },
                  },
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
          403: { $ref: '#/components/responses/Forbidden' },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
      put: {
        tags: ['Admin'],
        summary: 'Perbarui kategori default global (khusus Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/UuidId' }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  name: { type: 'string', maxLength: 50 },
                  type: { type: 'string', enum: ['income', 'expense'] },
                  icon: { type: 'string' },
                  color: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Kategori default berhasil diperbarui',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string' },
                    data: { type: 'object', properties: { category: { $ref: '#/components/schemas/Category' } } },
                  },
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
          403: { $ref: '#/components/responses/Forbidden' },
          404: { $ref: '#/components/responses/NotFound' },
          409: { $ref: '#/components/responses/Conflict' },
        },
      },
      delete: {
        tags: ['Admin'],
        summary: 'Hapus kategori default global (khusus Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/UuidId' }],
        responses: {
          200: {
            description: 'Kategori default berhasil dihapus',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/SuccessMessage' } } },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
          403: { $ref: '#/components/responses/Forbidden' },
          404: { $ref: '#/components/responses/NotFound' },
          409: { $ref: '#/components/responses/Conflict' },
        },
      },
    },
    '/api/admin/users': {
      get: {
        tags: ['Admin'],
        summary: 'Daftar pengguna terdaftar (khusus Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Cari nama atau email pengguna' },
        ],
        responses: {
          200: {
            description: 'Daftar pengguna',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: {
                      type: 'object',
                      properties: {
                        users: { type: 'array', items: { $ref: '#/components/schemas/User' } },
                      },
                    },
                  },
                },
              },
            },
          },
          401: { $ref: '#/components/responses/Unauthorized' },
          403: { $ref: '#/components/responses/Forbidden' },
        },
      },
    },
    '/api/admin/users/{id}/status': {
      put: {
        tags: ['Admin'],
        summary: 'Aktifkan atau nonaktifkan akun pengguna (khusus Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/UuidId' }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['is_active'],
                properties: {
                  is_active: { type: 'boolean', example: false },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Status akun berhasil diubah',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string' },
                    data: { type: 'object', properties: { user: { $ref: '#/components/schemas/User' } } },
                  },
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
          403: { $ref: '#/components/responses/Forbidden' },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
    },
    '/api/chat': {
      post: {
        tags: ['Chatbot'],
        summary: 'Kirim pesan ke asisten keuangan DuitKu',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['message'],
                properties: {
                  message: { type: 'string', maxLength: 500, example: 'Berapa total saldo saya?' },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Balasan chatbot berdasarkan data keuangan pengguna',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: {
                      type: 'object',
                      properties: {
                        reply: { type: 'string' },
                        mode: { type: 'string', enum: ['ai', 'rule-based'], example: 'ai' },
                        intent: { type: 'string', example: 'wallets' },
                        suggestions: { type: 'array', items: { type: 'string' } },
                        timestamp: { type: 'string', format: 'date-time' },
                      },
                    },
                  },
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
        },
      },
    },
  },
};

module.exports = swaggerSpec;
