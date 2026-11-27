CREATE TABLE "bitacora" (
	"id" serial PRIMARY KEY NOT NULL,
	"usuario_id" integer,
	"tienda_id" integer,
	"operacion" varchar(40) NOT NULL,
	"entidad" varchar(30) NOT NULL,
	"entidad_id" integer,
	"detalle" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"fecha_hora" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "clientes" (
	"id" serial PRIMARY KEY NOT NULL,
	"tienda_id" integer NOT NULL,
	"nro_documento" varchar(8) NOT NULL,
	"nombres" varchar(80) NOT NULL,
	"apellidos" varchar(80) NOT NULL,
	"telefono" varchar(20) DEFAULT '' NOT NULL,
	"direccion" varchar(200) DEFAULT '' NOT NULL,
	"tipo_tasa" varchar(8) NOT NULL,
	"tasa" numeric(12, 7) NOT NULL,
	"capitalizacion_dias" integer,
	"tipo_tasa_mora" varchar(8) NOT NULL,
	"tasa_mora" numeric(12, 7) NOT NULL,
	"capitalizacion_mora_dias" integer,
	"moneda" varchar(3) NOT NULL,
	"limite_credito" numeric(12, 2) NOT NULL,
	"max_meses" integer NOT NULL,
	"dia_corte" integer NOT NULL,
	"hora_corte" varchar(5) DEFAULT '23:59' NOT NULL,
	"dia_pago" integer NOT NULL,
	"pacto_capitalizacion" boolean DEFAULT false NOT NULL,
	"estado" varchar(10) DEFAULT 'ACTIVO' NOT NULL,
	"creado_en" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "compras" (
	"id" serial PRIMARY KEY NOT NULL,
	"cliente_id" integer NOT NULL,
	"fecha_hora" varchar(16) NOT NULL,
	"monto_total" numeric(12, 2) NOT NULL,
	"modalidad" varchar(8) NOT NULL,
	"n_cuotas" integer DEFAULT 1 NOT NULL,
	"tea" numeric(12, 7) NOT NULL,
	"fecha_corte_ciclo" date NOT NULL,
	"fecha_pago_ciclo" date NOT NULL,
	"dias_gracia" integer NOT NULL,
	"interes" numeric(12, 2),
	"monto_capitalizado" numeric(12, 2),
	"estado" varchar(10) DEFAULT 'PENDIENTE' NOT NULL,
	"creado_en" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cuotas" (
	"id" serial PRIMARY KEY NOT NULL,
	"compra_id" integer NOT NULL,
	"numero" integer NOT NULL,
	"fecha_corte" date NOT NULL,
	"fecha_vencimiento" date NOT NULL,
	"saldo_inicial" numeric(12, 2) NOT NULL,
	"interes" numeric(12, 2) NOT NULL,
	"amortizacion" numeric(12, 2) NOT NULL,
	"cuota" numeric(12, 2) NOT NULL,
	"saldo_final" numeric(12, 2) NOT NULL,
	"estado" varchar(10) DEFAULT 'PENDIENTE' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "detalles_compra" (
	"id" serial PRIMARY KEY NOT NULL,
	"compra_id" integer NOT NULL,
	"producto_id" integer NOT NULL,
	"cantidad" numeric(10, 2) NOT NULL,
	"precio_unitario" numeric(12, 2) NOT NULL,
	"subtotal" numeric(12, 2) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "detalles_listado" (
	"id" serial PRIMARY KEY NOT NULL,
	"listado_id" integer NOT NULL,
	"compra_id" integer,
	"cuota_id" integer,
	"concepto" varchar(120) NOT NULL,
	"fecha" varchar(16) NOT NULL,
	"capital" numeric(12, 2) NOT NULL,
	"interes" numeric(12, 2) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "listados_pago" (
	"id" serial PRIMARY KEY NOT NULL,
	"cliente_id" integer NOT NULL,
	"fecha_corte" date NOT NULL,
	"fecha_pago" date NOT NULL,
	"total_capital" numeric(12, 2) NOT NULL,
	"total_interes" numeric(12, 2) NOT NULL,
	"total" numeric(12, 2) NOT NULL,
	"estado" varchar(10) DEFAULT 'PENDIENTE' NOT NULL,
	"creado_en" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pagos" (
	"id" serial PRIMARY KEY NOT NULL,
	"listado_id" integer NOT NULL,
	"fecha_pago_real" date NOT NULL,
	"dias_mora" integer NOT NULL,
	"interes_mora" numeric(12, 2) NOT NULL,
	"interes_compensatorio" numeric(12, 2) NOT NULL,
	"capital" numeric(12, 2) NOT NULL,
	"monto_pagado" numeric(12, 2) NOT NULL,
	"creado_en" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "pagos_listado_id_unique" UNIQUE("listado_id")
);
--> statement-breakpoint
CREATE TABLE "productos" (
	"id" serial PRIMARY KEY NOT NULL,
	"tienda_id" integer NOT NULL,
	"nombre" varchar(100) NOT NULL,
	"marca" varchar(100) DEFAULT '' NOT NULL,
	"proveedor" varchar(100) DEFAULT '' NOT NULL,
	"descripcion" varchar(200) DEFAULT '' NOT NULL,
	"unidad_medida" varchar(20) NOT NULL,
	"imagen_url" text DEFAULT '' NOT NULL,
	"precio_contado" numeric(12, 2) NOT NULL,
	"precio_lista" numeric(12, 2) NOT NULL,
	"modalidad_venta" varchar(8) DEFAULT 'AMBAS' NOT NULL,
	"estado" varchar(10) DEFAULT 'ACTIVO' NOT NULL,
	"creado_en" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tiendas" (
	"id" serial PRIMARY KEY NOT NULL,
	"ruc" varchar(11) NOT NULL,
	"razon_social" varchar(150) NOT NULL,
	"giro" varchar(50) NOT NULL,
	"direccion" varchar(200) DEFAULT '' NOT NULL,
	"telefono" varchar(20) DEFAULT '' NOT NULL,
	"moneda" varchar(3) DEFAULT 'PEN' NOT NULL,
	"estado" varchar(10) DEFAULT 'ACTIVO' NOT NULL,
	"creado_en" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "tiendas_ruc_unique" UNIQUE("ruc")
);
--> statement-breakpoint
CREATE TABLE "usuarios" (
	"id" serial PRIMARY KEY NOT NULL,
	"username" varchar(30) NOT NULL,
	"password_hash" text NOT NULL,
	"rol" varchar(15) NOT NULL,
	"estado" varchar(10) DEFAULT 'ACTIVO' NOT NULL,
	"tienda_id" integer,
	"cliente_id" integer,
	"creado_en" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "usuarios_username_unique" UNIQUE("username")
);
--> statement-breakpoint
ALTER TABLE "bitacora" ADD CONSTRAINT "bitacora_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bitacora" ADD CONSTRAINT "bitacora_tienda_id_tiendas_id_fk" FOREIGN KEY ("tienda_id") REFERENCES "public"."tiendas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clientes" ADD CONSTRAINT "clientes_tienda_id_tiendas_id_fk" FOREIGN KEY ("tienda_id") REFERENCES "public"."tiendas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "compras" ADD CONSTRAINT "compras_cliente_id_clientes_id_fk" FOREIGN KEY ("cliente_id") REFERENCES "public"."clientes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cuotas" ADD CONSTRAINT "cuotas_compra_id_compras_id_fk" FOREIGN KEY ("compra_id") REFERENCES "public"."compras"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "detalles_compra" ADD CONSTRAINT "detalles_compra_compra_id_compras_id_fk" FOREIGN KEY ("compra_id") REFERENCES "public"."compras"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "detalles_compra" ADD CONSTRAINT "detalles_compra_producto_id_productos_id_fk" FOREIGN KEY ("producto_id") REFERENCES "public"."productos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "detalles_listado" ADD CONSTRAINT "detalles_listado_listado_id_listados_pago_id_fk" FOREIGN KEY ("listado_id") REFERENCES "public"."listados_pago"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "detalles_listado" ADD CONSTRAINT "detalles_listado_compra_id_compras_id_fk" FOREIGN KEY ("compra_id") REFERENCES "public"."compras"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "detalles_listado" ADD CONSTRAINT "detalles_listado_cuota_id_cuotas_id_fk" FOREIGN KEY ("cuota_id") REFERENCES "public"."cuotas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listados_pago" ADD CONSTRAINT "listados_pago_cliente_id_clientes_id_fk" FOREIGN KEY ("cliente_id") REFERENCES "public"."clientes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pagos" ADD CONSTRAINT "pagos_listado_id_listados_pago_id_fk" FOREIGN KEY ("listado_id") REFERENCES "public"."listados_pago"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "productos" ADD CONSTRAINT "productos_tienda_id_tiendas_id_fk" FOREIGN KEY ("tienda_id") REFERENCES "public"."tiendas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "usuarios" ADD CONSTRAINT "usuarios_tienda_id_tiendas_id_fk" FOREIGN KEY ("tienda_id") REFERENCES "public"."tiendas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "usuarios" ADD CONSTRAINT "usuarios_cliente_id_clientes_id_fk" FOREIGN KEY ("cliente_id") REFERENCES "public"."clientes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "clientes_tienda_documento" ON "clientes" USING btree ("tienda_id","nro_documento");--> statement-breakpoint
CREATE INDEX "compras_cliente" ON "compras" USING btree ("cliente_id");--> statement-breakpoint
CREATE INDEX "compras_pago" ON "compras" USING btree ("cliente_id","fecha_pago_ciclo");--> statement-breakpoint
CREATE INDEX "cuotas_compra" ON "cuotas" USING btree ("compra_id");--> statement-breakpoint
CREATE INDEX "cuotas_vencimiento" ON "cuotas" USING btree ("fecha_vencimiento");--> statement-breakpoint
CREATE UNIQUE INDEX "listados_cliente_pago" ON "listados_pago" USING btree ("cliente_id","fecha_pago");--> statement-breakpoint
CREATE INDEX "productos_tienda" ON "productos" USING btree ("tienda_id");