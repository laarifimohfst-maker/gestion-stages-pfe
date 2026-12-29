package com.gestionstages.backend.service;

import com.gestionstages.backend.entity.*;
import com.gestionstages.backend.enums.*;
import com.gestionstages.backend.exception.ApiException;
import com.gestionstages.backend.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AccessService {
  private final UserRepository users;

  public User current() {
    Object p = SecurityContextHolder.getContext().getAuthentication().getPrincipal();
    if (!(p instanceof Jwt jwt)) throw ApiException.forbidden();
    User u = users.findById(Long.valueOf(jwt.getSubject())).orElseThrow(ApiException::forbidden);
    if (u.getStatus() != AccountStatus.ACTIVE
        || u.getTokenVersion() != ((Number) jwt.getClaim("ver")).longValue())
      throw ApiException.forbidden();
    return u;
  }

  public void role(User u, Role... roles) {
    for (Role r : roles) if (u.getRole() == r) return;
    throw ApiException.forbidden();
  }

  public void owner(User u, Long owner) {
    if (u.getRole() != Role.ADMIN && !u.getId().equals(owner)) throw ApiException.forbidden();
  }
}
