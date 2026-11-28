package com.snake.backend.controller;

import com.snake.backend.common.response.Result;
import com.snake.backend.model.dto.LoginDTO;
import com.snake.backend.model.dto.RegisterDTO;
import com.snake.backend.model.vo.AuthTokenVO;
import com.snake.backend.model.vo.UserVO;
import com.snake.backend.service.UserService;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import javax.servlet.http.HttpServletRequest;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserService userService;

    public AuthController(UserService userService) {
        this.userService = userService;
    }

    @PostMapping("/register")
    public Result<AuthTokenVO> register(@Validated @RequestBody RegisterDTO registerDTO) {
        AuthTokenVO authTokenVO = userService.register(registerDTO);
        return Result.success(authTokenVO);
    }

    @PostMapping("/login")
    public Result<AuthTokenVO> login(@Validated @RequestBody LoginDTO loginDTO) {
        AuthTokenVO authTokenVO = userService.login(loginDTO);
        return Result.success(authTokenVO);
    }

    @GetMapping("/me")
    public Result<UserVO> getCurrentUser(HttpServletRequest request) {
        Long userId = (Long) request.getAttribute("currentUserId");
        UserVO userVO = userService.getCurrentUser(userId);
        return Result.success(userVO);
    }
}
