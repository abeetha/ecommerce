-- =============================================================================
-- V1__init_schema.sql
-- Enterprise E-Commerce & Order Fulfilment Platform - Initial PostgreSQL Schema
-- =============================================================================

CREATE SEQUENCE IF NOT EXISTS order_number_seq
    START WITH 1000
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

-- -----------------------------------------------------------------------------
-- Products
-- -----------------------------------------------------------------------------
CREATE TABLE products (
    id              BIGSERIAL       PRIMARY KEY,
    sku             VARCHAR(64)     NOT NULL,
    name            VARCHAR(200)    NOT NULL,
    description     TEXT,
    price           NUMERIC(12, 2)  NOT NULL,
    stock_quantity  INTEGER         NOT NULL,
    active          BOOLEAN         NOT NULL DEFAULT TRUE,
    version         BIGINT          NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMPTZ     NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT uq_products_sku UNIQUE (sku),
    CONSTRAINT chk_products_price_positive CHECK (price > 0),
    CONSTRAINT chk_products_stock_non_negative CHECK (stock_quantity >= 0)
);

CREATE INDEX idx_products_active ON products (active);
CREATE INDEX idx_products_name ON products (name);
CREATE INDEX idx_products_created_at ON products (created_at DESC);

-- -----------------------------------------------------------------------------
-- Customers
-- -----------------------------------------------------------------------------
CREATE TABLE customers (
    id          BIGSERIAL       PRIMARY KEY,
    full_name   VARCHAR(150)    NOT NULL,
    email       VARCHAR(255)    NOT NULL,
    phone       VARCHAR(40)     NOT NULL,
    created_at  TIMESTAMPTZ     NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT uq_customers_email UNIQUE (email)
);

-- -----------------------------------------------------------------------------
-- Customer Orders
-- -----------------------------------------------------------------------------
CREATE TABLE customer_orders (
    id                  BIGSERIAL       PRIMARY KEY,
    order_number        VARCHAR(40)     NOT NULL,
    customer_id         BIGINT,
    customer_name       VARCHAR(150)    NOT NULL,
    customer_email      VARCHAR(255)    NOT NULL,
    customer_phone      VARCHAR(40)     NOT NULL,
    shipping_address    VARCHAR(500)    NOT NULL,
    subtotal            NUMERIC(12, 2)  NOT NULL,
    total_amount        NUMERIC(12, 2)  NOT NULL,
    status              VARCHAR(32)     NOT NULL,
    version             BIGINT          NOT NULL DEFAULT 0,
    created_at          TIMESTAMPTZ     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMPTZ     NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT uq_customer_orders_order_number UNIQUE (order_number),
    CONSTRAINT fk_customer_orders_customer FOREIGN KEY (customer_id)
        REFERENCES customers (id) ON DELETE SET NULL,
    CONSTRAINT chk_customer_orders_subtotal_non_negative CHECK (subtotal >= 0),
    CONSTRAINT chk_customer_orders_total_non_negative CHECK (total_amount >= 0),
    CONSTRAINT chk_customer_orders_status CHECK (
        status IN ('PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED')
    )
);

CREATE INDEX idx_customer_orders_customer_id ON customer_orders (customer_id);
CREATE INDEX idx_customer_orders_status ON customer_orders (status);
CREATE INDEX idx_customer_orders_created_at ON customer_orders (created_at DESC);
CREATE INDEX idx_customer_orders_customer_email ON customer_orders (customer_email);

-- -----------------------------------------------------------------------------
-- Order Items (immutable snapshot of product attributes at purchase time)
-- -----------------------------------------------------------------------------
CREATE TABLE order_items (
    id                      BIGSERIAL       PRIMARY KEY,
    order_id                BIGINT          NOT NULL,
    product_id              BIGINT          NOT NULL,
    product_name_snapshot   VARCHAR(200)    NOT NULL,
    sku_snapshot            VARCHAR(64)     NOT NULL,
    unit_price_snapshot     NUMERIC(12, 2)  NOT NULL,
    quantity                INTEGER         NOT NULL,
    line_total              NUMERIC(12, 2)  NOT NULL,

    CONSTRAINT fk_order_items_order FOREIGN KEY (order_id)
        REFERENCES customer_orders (id) ON DELETE CASCADE,
    CONSTRAINT fk_order_items_product FOREIGN KEY (product_id)
        REFERENCES products (id) ON DELETE RESTRICT,
    CONSTRAINT chk_order_items_unit_price_positive CHECK (unit_price_snapshot > 0),
    CONSTRAINT chk_order_items_quantity_positive CHECK (quantity > 0),
    CONSTRAINT chk_order_items_line_total_positive CHECK (line_total > 0)
);

CREATE INDEX idx_order_items_order_id ON order_items (order_id);
CREATE INDEX idx_order_items_product_id ON order_items (product_id);
