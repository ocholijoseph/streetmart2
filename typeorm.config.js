"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppDataSource = void 0;
const typeorm_1 = require("typeorm");
const environment_1 = require("./src/config/environment");
exports.AppDataSource = new typeorm_1.DataSource({
    type: 'postgres',
    host: environment_1.config.DB_HOST,
    port: environment_1.config.DB_PORT,
    username: environment_1.config.DB_USER,
    password: environment_1.config.DB_PASSWORD,
    database: environment_1.config.DB_NAME,
    synchronize: false,
    logging: environment_1.config.NODE_ENV === 'development',
    entities: ['src/models/**/*.ts'],
    migrations: ['src/migrations/**/*.ts'],
    subscribers: ['src/subscribers/**/*.ts'],
});
