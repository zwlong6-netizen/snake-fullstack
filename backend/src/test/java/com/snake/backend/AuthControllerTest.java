package com.snake.backend;

import com.snake.backend.common.response.Result;
import com.snake.backend.model.dto.LoginDTO;
import com.snake.backend.model.dto.RegisterDTO;
import com.snake.backend.model.vo.AuthTokenVO;
import com.snake.backend.model.vo.UserVO;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.*;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
public class AuthControllerTest {

    @Autowired
    private TestRestTemplate restTemplate;

    @Test
    public void testRegisterLoginAndGetMeFlow() {
        String username = "player_" + (System.currentTimeMillis() % 10000000);
        String password = "matrix_password_123";

        // 1. 注册
        RegisterDTO registerDTO = new RegisterDTO();
        registerDTO.setUsername(username);
        registerDTO.setPassword(password);
        registerDTO.setNickname("赛博黑客");

        ResponseEntity<Result> regResp = restTemplate.postForEntity(
                "/api/auth/register",
                registerDTO,
                Result.class
        );

        assertEquals(HttpStatus.OK, regResp.getStatusCode());
        assertNotNull(regResp.getBody());
        assertEquals(200, regResp.getBody().getCode());

        // 2. 登录
        LoginDTO loginDTO = new LoginDTO();
        loginDTO.setUsername(username);
        loginDTO.setPassword(password);

        ResponseEntity<Result> loginResp = restTemplate.postForEntity(
                "/api/auth/login",
                loginDTO,
                Result.class
        );

        assertEquals(HttpStatus.OK, loginResp.getStatusCode());
        assertEquals(200, loginResp.getBody().getCode());

        // 获取 token 并调用 /me
        @SuppressWarnings("unchecked")
        java.util.Map<String, Object> data = (java.util.Map<String, Object>) loginResp.getBody().getData();
        assertNotNull(data);
        String token = (String) data.get("token");
        assertNotNull(token);

        HttpHeaders headers = new HttpHeaders();
        headers.set("Authorization", "Bearer " + token);
        HttpEntity<Void> entity = new HttpEntity<>(headers);

        ResponseEntity<Result> meResp = restTemplate.exchange(
                "/api/auth/me",
                HttpMethod.GET,
                entity,
                Result.class
        );

        assertEquals(HttpStatus.OK, meResp.getStatusCode());
        assertEquals(200, meResp.getBody().getCode());
        @SuppressWarnings("unchecked")
        java.util.Map<String, Object> userData = (java.util.Map<String, Object>) meResp.getBody().getData();
        assertEquals(username, userData.get("username"));
        assertEquals("赛博黑客", userData.get("nickname"));
    }

    @Test
    public void testDuplicateRegisterFails() {
        String username = "dup_" + (System.currentTimeMillis() % 10000000);
        RegisterDTO reg = new RegisterDTO();
        reg.setUsername(username);
        reg.setPassword("secret123");

        ResponseEntity<Result> first = restTemplate.postForEntity("/api/auth/register", reg, Result.class);
        assertEquals(200, first.getBody().getCode());

        ResponseEntity<Result> second = restTemplate.postForEntity("/api/auth/register", reg, Result.class);
        assertEquals(409, second.getBody().getCode());
    }

    @Test
    public void testUnauthorizedAccess() {
        ResponseEntity<Result> resp = restTemplate.getForEntity("/api/auth/me", Result.class);
        assertEquals(401, resp.getBody().getCode());
    }
}
