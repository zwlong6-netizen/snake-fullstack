package com.snake.backend.model.vo;

import java.io.Serializable;

public class AuthTokenVO implements Serializable {
    private static final long serialVersionUID = 1L;

    private String token;
    private UserVO user;

    public AuthTokenVO() {}

    public AuthTokenVO(String token, UserVO user) {
        this.token = token;
        this.user = user;
    }

    public String getToken() { return token; }
    public void setToken(String token) { this.token = token; }

    public UserVO getUser() { return user; }
    public void setUser(UserVO user) { this.user = user; }
}
