-- -----------------------------------------------------
-- Base de datos `apexiron_d`
-- -----------------------------------------------------
DROP SCHEMA IF EXISTS apexiron_db;

CREATE SCHEMA IF NOT EXISTS apexiron_db
DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE apexiron_db;

-- -----------------------------------------------------
-- Tabla `usuario`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS usuario (
	id_usuario INT AUTO_INCREMENT PRIMARY KEY,
	apellido VARCHAR(45) NOT NULL,
	nombre VARCHAR(45) NOT NULL,
	correo VARCHAR(100) NOT NULL UNIQUE,
	contraseña VARCHAR(255) NOT NULL,
	telefono VARCHAR(10) NOT NULL,
	direccion VARCHAR(150) NOT NULL,
	is_admin BOOLEAN NOT NULL DEFAULT FALSE
) ENGINE = InnoDB;


-- -----------------------------------------------------
-- Tabla `categoria`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS categoria (
	id_categoria INT AUTO_INCREMENT PRIMARY KEY,
	categoria VARCHAR(80) NOT NULL,
	nombre VARCHAR(80) NOT NULL,
	descripcion TEXT NOT NULL
) ENGINE = InnoDB;

-- -----------------------------------------------------
-- Tabla `producto`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS producto (
	id_producto INT AUTO_INCREMENT PRIMARY KEY,
	nombre VARCHAR(45) NOT NULL,
	descripcion TEXT NOT NULL,
	precio DECIMAL(10,2) NOT NULL,
	stock INT NOT NULL DEFAULT 0,
  
	categoria_id_categoria INT NOT NULL,
	CONSTRAINT fk_producto_categoria
		FOREIGN KEY (categoria_id_categoria)
		REFERENCES categoria(id_categoria)
) ENGINE = InnoDB;


-- -----------------------------------------------------
-- Tabla `pedido`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS pedido (
    id_pedido INT AUTO_INCREMENT PRIMARY KEY,
    fecha_pedido DATE NOT NULL,
    estado VARCHAR(45) NOT NULL,
    
    usuario_id_usuario INT NOT NULL,
	CONSTRAINT fk_pedido_usuario
    FOREIGN KEY (usuario_id_usuario)
		REFERENCES usuario(id_usuario)
) ENGINE = InnoDB;


-- -----------------------------------------------------
-- Tabla `detalle`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS detalle_pedido (
	id_detalle INT AUTO_INCREMENT PRIMARY KEY, 
    id_pedido INT NOT NULL,
    id_producto INT NOT NULL,

    cantidad INT NOT NULL,
    precio_unitario DECIMAL(10,2) NOT NULL,
    subtotal DECIMAL(10,2) NOT NULL,

	CONSTRAINT fk_detalle_pedido
    	FOREIGN KEY (id_pedido)
		REFERENCES pedido(id_pedido),
    CONSTRAINT fk_detalle_producto
		FOREIGN KEY (id_producto)
		REFERENCES producto(id_producto)
) ENGINE = InnoDB;