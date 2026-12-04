package com.ecommerce.platform.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import io.swagger.v3.oas.models.servers.Server;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI ecommerceOpenAPI(@Value("${server.port:8081}") int serverPort) {
        return new OpenAPI()
                .info(new Info()
                        .title("Enterprise E-Commerce & Order Fulfilment Platform API")
                        .version("v1")
                        .description("REST API for managing product catalog inventory, transactional customer orders, fulfilment lifecycle transitions, and operational dashboard metrics.")
                        .contact(new Contact()
                                .name("E-Commerce Platform Engineering")
                                .email("engineering@ecommerce-platform.local"))
                        .license(new License()
                                .name("Internal Enterprise License")))
                .servers(List.of(
                        new Server()
                                .url("http://localhost:" + serverPort)
                                .description("Local API Server")
                ));
    }
}
