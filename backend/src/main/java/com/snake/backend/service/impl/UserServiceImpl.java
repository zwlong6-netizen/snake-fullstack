package com.snake.backend.service.impl;

import com.snake.backend.common.exception.BusinessException;
import com.snake.backend.common.util.JwtTokenUtil;
import com.snake.backend.dao.UserMapper;
import com.snake.backend.model.dto.LoginDTO;
import com.snake.backend.model.dto.RegisterDTO;
import com.snake.backend.model.entity.User;
import com.snake.backend.model.vo.AuthTokenVO;
import com.snake.backend.model.vo.UserVO;
import com.snake.backend.service.UserService;
import org.springframework.beans.BeanUtils;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserServiceImpl implements UserService {

    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenUtil jwtTokenUtil;

    public UserServiceImpl(UserMapper userMapper, PasswordEncoder passwordEncoder, JwtTokenUtil jwtTokenUtil) {
        this.userMapper = userMapper;
        this.passwordEncoder = passwordEncoder;
        this.jwtTokenUtil = jwtTokenUtil;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public AuthTokenVO register(RegisterDTO registerDTO) {
        User existing = userMapper.findByUsername(registerDTO.getUsername());
        if (existing != null) {
            throw new BusinessException(409, "该用户名已被注册");
        }

        User user = new User();
        user.setUsername(registerDTO.getUsername());
        user.setPasswordHash(passwordEncoder.encode(registerDTO.getPassword()));
        user.setNickname(registerDTO.getNickname() != null && !registerDTO.getNickname().trim().isEmpty() 
                ? registerDTO.getNickname().trim() 
                : registerDTO.getUsername());

        userMapper.insert(user);

        UserVO userVO = convertToVO(user);
        String token = jwtTokenUtil.generateToken(user.getId(), user.getUsername());
        return new AuthTokenVO(token, userVO);
    }

    @Override
    public AuthTokenVO login(LoginDTO loginDTO) {
        User user = userMapper.findByUsername(loginDTO.getUsername());
        if (user == null) {
            throw new BusinessException(401, "用户名或密码错误");
        }

        if (!passwordEncoder.matches(loginDTO.getPassword(), user.getPasswordHash())) {
            throw new BusinessException(401, "用户名或密码错误");
        }

        UserVO userVO = convertToVO(user);
        String token = jwtTokenUtil.generateToken(user.getId(), user.getUsername());
        return new AuthTokenVO(token, userVO);
    }

    @Override
    public UserVO getCurrentUser(Long userId) {
        User user = userMapper.findById(userId);
        if (user == null) {
            throw new BusinessException(404, "用户不存在");
        }
        return convertToVO(user);
    }

    private UserVO convertToVO(User user) {
        UserVO vo = new UserVO();
        BeanUtils.copyProperties(user, vo);
        return vo;
    }
}
