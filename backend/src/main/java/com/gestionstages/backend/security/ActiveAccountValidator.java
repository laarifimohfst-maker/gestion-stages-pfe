package com.gestionstages.backend.security;

import com.gestionstages.backend.enums.AccountStatus;
import com.gestionstages.backend.repository.UserRepository;
import org.springframework.security.oauth2.core.*;
import org.springframework.security.oauth2.jwt.Jwt;

public class ActiveAccountValidator implements OAuth2TokenValidator<Jwt> {
  private final UserRepository users;

  public ActiveAccountValidator(UserRepository users) {
    this.users = users;
  }

  @Override
  public OAuth2TokenValidatorResult validate(Jwt jwt) {
    try {
      Long id = Long.valueOf(jwt.getSubject());
      Number version = jwt.getClaim("ver");
      if (version != null
          && users
              .findById(id)
              .filter(
                  u ->
                      u.getStatus() == AccountStatus.ACTIVE
                          && u.getTokenVersion() == version.longValue())
              .isPresent()) return OAuth2TokenValidatorResult.success();
    } catch (IllegalArgumentException e) {
      /* Invalid subject is an authentication failure. */
    }
    return OAuth2TokenValidatorResult.failure(
        new OAuth2Error("invalid_token", "Compte ou session invalide", null));
  }
}
