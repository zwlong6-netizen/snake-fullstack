package com.snake.backend.service;

import com.snake.backend.model.dto.LoginDTO;
import com.snake.backend.model.dto.RegisterDTO;
import com.snake.backend.model.vo.AuthTokenVO;
import com.snake.backend.model.vo.UserVO;

public interface UserService {
    AuthTokenVO register(RegisterDTO registerDTO);
    AuthTokenVO login(LoginDTO loginDTO);
    UserVO getCurrentUser(Long userId);
}
