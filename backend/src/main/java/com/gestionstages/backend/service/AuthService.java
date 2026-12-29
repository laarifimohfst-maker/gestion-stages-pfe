package com.gestionstages.backend.service;

import com.gestionstages.backend.dto.Requests.Login;
import com.gestionstages.backend.dto.Responses.Token;
import com.gestionstages.backend.enums.AccountStatus;
import com.gestionstages.backend.exception.ApiException;
import com.gestionstages.backend.mapper.ApiMapper;
import com.gestionstages.backend.repository.UserRepository;
import com.gestionstages.backend.security.JwtService;
import java.util.Locale;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthService {
  private final UserRepository users;
  private final PasswordEncoder passwords;
  private final JwtService jwt;
  private static final String DUMMY_HASH =
      "$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxeFZOGQNQRYw4fmC2rB4mJt8G6";

  @Transactional(readOnly = true)
  public Token login(Login r) {
    var found = users.findByEmail(r.email().strip().toLowerCase(Locale.ROOT));
    boolean valid =
        passwords.matches(r.password(), found.map(u -> u.getPasswordHash()).orElse(DUMMY_HASH));
    if (found.isEmpty() || !valid || found.get().getStatus() != AccountStatus.ACTIVE)
      throw new ApiException(
          HttpStatus.UNAUTHORIZED, "Identifiants invalides ou compte indisponible");
    var u = found.get();
    return new Token(jwt.issue(u), "Bearer", jwt.expiration(), ApiMapper.user(u));
  }
}
