package com.gestionstages.backend.controller;

import com.gestionstages.backend.dto.Requests.*;
import com.gestionstages.backend.dto.Responses.*;
import com.gestionstages.backend.enums.*;
import com.gestionstages.backend.service.*;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
public class ProfileController {
  private final UserService users;
  private final AccessService access;

  @GetMapping("/api/students/me")
  public UserView student() {
    access.role(access.current(), Role.STUDENT);
    return users.profile();
  }

  @PutMapping("/api/students/me")
  public UserView studentUpdate(@Valid @RequestBody Profile p) {
    access.role(access.current(), Role.STUDENT);
    return users.update(p);
  }

  @GetMapping("/api/companies/me")
  public UserView company() {
    access.role(access.current(), Role.COMPANY);
    return users.profile();
  }

  @PutMapping("/api/companies/me")
  public UserView companyUpdate(@Valid @RequestBody Profile p) {
    access.role(access.current(), Role.COMPANY);
    return users.update(p);
  }

  @GetMapping("/api/supervisors/me")
  public UserView supervisor() {
    access.role(access.current(), Role.SUPERVISOR);
    return users.profile();
  }

  @PutMapping("/api/supervisors/me")
  public UserView supervisorUpdate(@Valid @RequestBody Profile p) {
    access.role(access.current(), Role.SUPERVISOR);
    return users.update(p);
  }
}
