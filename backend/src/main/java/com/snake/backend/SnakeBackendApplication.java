package com.snake.backend;

import org.mybatis.spring.annotation.MapperScan;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
@MapperScan("com.snake.backend.dao")
public class SnakeBackendApplication {
    public static void main(String[] args) {
        SpringApplication.run(SnakeBackendApplication.class, args);
    }
}
