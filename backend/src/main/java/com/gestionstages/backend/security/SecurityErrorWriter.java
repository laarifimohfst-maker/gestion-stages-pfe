package com.gestionstages.backend.security;

import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Instant;

/** Produces the same error envelope as controller advice, without reflecting request data. */
public final class SecurityErrorWriter {
  private SecurityErrorWriter() {}

  public static void write(HttpServletResponse response, int status) throws IOException {
    String message =
        status == 401 ? "Authentification requise ou session invalide" : "Acces refuse";
    response.setStatus(status);
    response.setContentType("application/json");
    response.setCharacterEncoding("UTF-8");
    response
        .getWriter()
        .printf(
            "{\"timestamp\":\"%s\",\"status\":%d,\"message\":\"%s\",\"errors\":{}}",
            Instant.now(), status, message);
  }
}
