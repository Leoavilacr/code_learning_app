// backend/models/User.js
const { Model, DataTypes } = require('sequelize');

class User extends Model {
  static associate(models) {
    // Progreso de juegos
    if (models.GameProgress) {
      User.hasMany(models.GameProgress, {
        foreignKey: 'userId',
        as: 'gameProgress',
      });
    }
  }
}

module.exports = (sequelize) => {
  User.init(
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },

      // Si más adelante usas Google u otros, lo puedes dejar
      googleId: {
        type: DataTypes.STRING,
        unique: true,
        allowNull: true,
      },

      name: {
        type: DataTypes.STRING,
        allowNull: true,
      },

      email: {
        type: DataTypes.STRING,
        allowNull: true,
      },

      // 🔹 NUEVO: usuario / password locales
      username: {
        type: DataTypes.STRING,
        unique: true,
        allowNull: true, // puede ser null si el user viene de Google
      },

      passwordHash: {
        type: DataTypes.STRING,
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: 'User',
      tableName: 'Users',
      timestamps: true,
    }
  );

  return User;
};
