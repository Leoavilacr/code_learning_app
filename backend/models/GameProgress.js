// backend/models/GameProgress.js
const { Model, DataTypes } = require('sequelize');

class GameProgress extends Model {
  static associate(models) {
    if (models.User) {
      GameProgress.belongsTo(models.User, {
        foreignKey: 'userId',
        as: 'user',
      });
    }
  }
}

module.exports = (sequelize) => {
  GameProgress.init(
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      // clave del juego: 'maze', 'sorting', etc.
      gameKey: {
        type: DataTypes.STRING(50),
        allowNull: false,
      },
      level: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 1,
      },
      completedStages: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      totalAttempts: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
    },
    {
      sequelize,
      modelName: 'GameProgress',
      tableName: 'GameProgress',
      timestamps: true,
    }
  );

  return GameProgress;
};
