USE apexiron_db;


INSERT INTO usuario(apellido,nombre,correo,contraseña,telefono,direccion) VALUES 
('Perez','Juan Carlos','jc.perez.87@gmail.com','JCPerez87#','5541928374','Av. Division del Norte 2415, Portales Norte'),
('Mendoza','Sofia','sofia.mendoza94@gmail.com','SofiM94*','5538492014','Av. Insurgentes Sur 1420, Col. Del Valle'),
('Hernandez','Carlos','carlos.hdz.mtz@hotmail.com','Carlos2026!','3319482750','Calle Morelos 415, Col. Centro'),
('Ramirez','Valeria','val.ramirez88@gmail.com','ValeRam88#','8120938471','Av. Eugenio Garza Sada 2501, Tecnologico'),
('Castillo','Alejandro','alejandro.castillo@outlook.com','AlexCast_25','5548291038','Calz. de Tlalpan 3020, Coapa'),
('Morales','Fernanda','fer.morales.g@gmail.com','FerMorales1$','2224918273','Blvd. Atlixco 1804, Col. Belisario Dominguez'),
('Ortiz','Diego','diego_ortiz_91@yahoo.com.mx','DiegoO91#','5561029384','Calle Durango 205, Roma Norte'),
('Vargas','Mariana','mariana.vargas.c@gmail.com','MariVar2026*','4423910482','Av. Constituyentes 104, Col. Carretas'),
('Jimenez','Roberto','rjimenez.arq@gmail.com','RobJim79!','5529384710','Av. Revolucion 1267, Col. Los Alpes'),
('Cruz','Daniela','dani.cruz.lopez@hotmail.com','DaniCruz95#','9992837465','Calle 60 #482, Col. Centro, Merida'),
('Flores','Luis Fernando','luisfer.flores@gmail.com','LuisF2026$','3328491023','Av. Vallarta 3233, Vallarta Poniente'),
('Reyes','Paula','paula.reyes.m@outlook.com','PauReyes98*','5573920184','Calle Newton 156, Polanco'),
('Gutierrez','Jorge','jorge.gtz.85@gmail.com','JorgeG85#','8183920192','Av. Vasconcelos 310, San Pedro Garza Garcia'),
('Navarro','Camila','camila.navarro.r@gmail.com','CamiNav01!','5540192837','Av. Universidad 1900, Copilco'),
('Sanchez','Eduardo','eduardo.sanchez.v@yahoo.com','EduSan90$','6642938172','Blvd. Agua Caliente 4558, Aviacion');


INSERT INTO categoria(categoria,nombre,descripcion) VALUES 
('Componentes de alto rendimiento','Procesadores y Tarjetas Madre','Procesadores de ultima generacion y placas base para maxima velocidad.'),
('Componentes de alto rendimiento','Tarjetas de Video (GPU)','Tarjetas graficas dedicadas para gaming extremo, renderizado y edicion.'),
('Componentes de alto rendimiento','Memorias RAM','Modulos de memoria DDR4 y DDR5 de alta frecuencia para multitarea fluida.'),
('Componentes de alto rendimiento','Almacenamiento SSD y NVMe','Unidades de estado solido ultrarrapidas para arranque y carga instantanea.'),
('Componentes de alto rendimiento','Fuentes de Poder y Enfriamiento','Fuentes certificadas y sistemas de enfriamiento liquido o por aire.'),
('Laptops y Equipos Armados','Laptops Gamer','Poder portatil con graficos dedicados y pantallas de alta tasa de refresco.'),
('Laptops y Equipos Armados','Laptops de Trabajo y Estudio','Equipos ligeros y eficientes disenados para productividad y movilidad.'),
('Laptops y Equipos Armados','PC Gamer Armadas','Computadoras listas para jugar ensambladas con componentes de alto nivel.'),
('Laptops y Equipos Armados','Workstations Profesionales','Equipos de escritorio optimizados para arquitectura, diseno 3D y calculo.'),
('Laptops y Equipos Armados','PC de Oficina y Hogar','Computadoras confiables y compactas para tareas administrativas diarias.'),
('Perifericos y Accesorios','Teclados Mecanicos','Teclados mecanicos y de membrana con switches precisos e iluminacion RGB.'),
('Perifericos y Accesorios','Mouses de Alta Precision','Ratones opticos e inalambricos ergonomicos con sensores de alto DPI.'),
('Perifericos y Accesorios','Monitores de Alta Definicion','Pantallas Full HD, 2K y 4K con paneles IPS y tiempos de respuesta rapidos.'),
('Perifericos y Accesorios','Audifonos y Microfonos','Headsets con sonido envolvente y microfonos para streaming o llamadas.'),
('Perifericos y Accesorios','Webcams y Accesorios de Escritorio','Camaras web HD, mousepads XL, soportes para monitor y concentradores USB.');


INSERT INTO producto(nombre,descripcion,precio,stock,categoria_id_categoria) VALUES
('Procesador AMD Ryzen 5 7600','Procesador de 6 nucleos y 12 hilos con arquitectura Zen 4 (3.8 GHz a 5.1 GHz), TDP de 65 W, cache L3 de 32 MB.',3999.00,18,1),
('Tarjeta video ASUS Dual GeForce RTX 4060 8GB','Tarjeta grafica con 8 GB GDDR6, 3,072 nucleos CUDA y compatibilidad con DLSS 3. Sistema de ventilacion Axial-tech.',6499.00,12,2),
('Memoria RAM Kingston FURY Beast 16GB DDR5','Modulo DDR5 a 5,200 MT/s con disipador termico de perfil bajo. Soporta perfiles de overclocking Intel XMP 3.0.',1299.00,35,3),
('Ventilador Corsair AF120 RGB Elite','Ventilador PWM de 120 mm con velocidad de 550 a 2,100 rpm, iluminacion RGB de 8 LEDs y modo Zero RPM.',499.00,40,5),
('SSD ADATA LEGEND 800 1TB','Unidad NVMe PCIe Gen4 x4 con velocidades de hasta 3,500 MB/s de lectura y 2,200 MB/s de escritura.',1199.00,28,4),
('Tarjeta inalambrica Intel Wi-Fi 6E AX210','Modulo interno M.2 2230 con Wi-Fi 6E (banda de 6 GHz), velocidad de hasta 2.4 Gbps y Bluetooth integrado.',499.00,25,1),
('Mouse Logitech Pebble Mouse 2 M350s','Mouse Bluetooth ambidiestro ultra delgado con clics silenciosos, switch para 3 dispositivos y bateria de larga duracion.',399.00,50,12),
('Teclado Logitech MX Keys Mini','Teclado compacto inalámbrico con retroiluminacion inteligente de proximidad y teclas esfericas concavas.',2199.00,20,11),
('Monitor portatil ASUS ZenScreen MB16ACV 15.6','Pantalla secundaria portatil Full HD IPS con tratamiento antibacterial, filtro de luz azul y conexion hibrida USB-C/USB-A.',3999.00,14,13),
('Adaptador WiFi ASUS USB-AX56','Adaptador USB dual band WiFi 6 que ofrece hasta 1,800 Mbps de velocidad general con soporte para Beamforming.',899.00,22,15),
('Disco duro externo ADATA HD710 Pro 2TB','Disco portatil ultra resistente con protección contra agua y polvo IP68, carcasa de triple capa a prueba de golpes.',1399.00,30,4),
('Memoria USB Kingston DataTraveler Exodia 128','Memoria USB 3.2 Gen 1 liviana con capuchon protector y argolla grande para llavero. Ideal para transferencia rápida.',249.00,65,15),
('Router ASUS RT-AX55 WiFi 6','Router WiFi 6 doble banda AX1800 con tecnologias OFDMA y MU-MIMO, protección AiProtection de Trend Micro.',1599.00,16,15),
('Teclado mecánico Logitech G413 SE','Teclado de tamano completo con interruptores mecánicos tactiles, teclas de PBT y prevención de efecto fantasma.',1299.00,24,11),
('Microfono Logitech G Yeti GX','Micrófono dinamico USB con patrón supercardioide, tecnología Smart Audio Lock contra saturaciones e iluminacion RGB.',2499.00,15,14);


INSERT INTO pedido(fecha_pedido,estado,usuario_id_usuario) VALUES 
('2026-11-01','Pendiente',1),
('2026-11-02','Enviado',2),
('2026-11-03','Entregado',3),
('2026-11-04','Pendiente',4),
('2026-11-05','Enviado',5),
('2026-11-06','Cancelado',6),
('2026-11-07','Entregado',7),
('2026-11-08','Pendiente',8),
('2026-11-09','Enviado',9),
('2026-11-10','Entregado',10),
('2026-11-11','Pendiente',11),
('2026-11-12','Enviado',12),
('2026-11-13','Entregado',13),
('2026-11-14','Pendiente',14),
('2026-11-15','Cancelado',15);


INSERT INTO detalle_pedido(id_pedido,id_producto,cantidad,precio_unitario,subtotal) VALUES 
(1,1,1,3999.00,3999.00),
(2,3,2,2598.00/2,2598.00),
(3,7,1,399.00,399.00),
(4,2,1,6499.00,6499.00),
(5,5,2,2398.00/2,2398.00),
(6,8,1,2199.00,2199.00),
(7,4,3,1497.00/3,1497.00),
(8,9,1,3999.00,3999.00),
(9,12,4,996.00/4,996.00),
(10,11,1,1399.00,1399.00),
(11,14,1,1299.00,1299.00),
(12,15,1,2499.00,2499.00),
(13,10,2,1798.00/2,1798.00),
(14,13,1,1599.00,1599.00),
(15,6,2,998.00/2,998.00);