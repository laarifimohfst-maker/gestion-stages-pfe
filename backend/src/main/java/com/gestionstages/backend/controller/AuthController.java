package com.gestionstages.backend.controller;

import com.gestionstages.backend.dto.Requests.*;
import com.gestionstages.backend.dto.Responses.*;
import com.gestionstages.backend.enums.*;
import com.gestionstages.backend.service.*;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {
  private final UserService users;
  private final AuthService auth;

  @PostMapping("/register")
  @ResponseStatus(HttpStatus.CREATED)
  public UserView register(@Valid @RequestBody Register r) {
    return users.register(r);
  }

  @PostMapping("/login")
  public Token login(@Valid @RequestBody Login r) {
    return auth.login(r);
  }
}
