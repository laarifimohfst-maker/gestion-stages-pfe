package com.gestionstages.backend.security;

import com.gestionstages.backend.entity.User;
import java.time.Instant;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Service;

@Service
public class JwtService {
  private final JwtEncoder encoder;
  private final long expiration;

  public JwtService(JwtEncoder encoder, @Value("${app.jwt.expiration}") long expiration) {
    if (expiration <= 0) throw new IllegalArgumentException("JWT_EXPIRATION doit etre positive");
    this.encoder = encoder;
    this.expiration = expiration;
  }

  public long expiration() {
    return expiration;
  }

  public String issue(User u) {
    Instant now = Instant.now();
    JwtClaimsSet claims =
        JwtClaimsSet.builder()
            .issuer("gestion-stages")
            .subject(u.getId().toString())
            .issuedAt(now)
            .expiresAt(now.plusSeconds(expiration))
            .claim("ver", u.getTokenVersion())
            .build();
    return encoder
        .encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims))
        .getTokenValue();
  }
}
