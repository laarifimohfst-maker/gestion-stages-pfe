package com.gestionstages.backend.exception;

import java.time.Instant;
import java.util.*;
import org.springframework.dao.*;
import org.springframework.http.*;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;

@RestControllerAdvice
public class GlobalExceptionHandler {
  public record ErrorBody(
      Instant timestamp, int status, String message, Map<String, String> errors) {}

  private ResponseEntity<ErrorBody> error(
      HttpStatus status, String message, Map<String, String> fields) {
    return ResponseEntity.status(status)
        .body(new ErrorBody(Instant.now(), status.value(), message, fields));
  }

  @ExceptionHandler(ApiException.class)
  ResponseEntity<ErrorBody> api(ApiException e) {
    return error(e.getStatus(), e.getMessage(), Map.of());
  }

  @ExceptionHandler(MethodArgumentNotValidException.class)
  ResponseEntity<ErrorBody> validation(MethodArgumentNotValidException e) {
    Map<String, String> fields = new LinkedHashMap<>();
    e.getBindingResult()
        .getFieldErrors()
        .forEach(f -> fields.put(f.getField(), f.getDefaultMessage()));
    return error(HttpStatus.BAD_REQUEST, "Donnees invalides", fields);
  }

  @ExceptionHandler(AccessDeniedException.class)
  ResponseEntity<ErrorBody> denied() {
    return error(HttpStatus.FORBIDDEN, "Acces refuse", Map.of());
  }

  @ExceptionHandler({DataIntegrityViolationException.class, ConcurrencyFailureException.class})
  ResponseEntity<ErrorBody> conflict() {
    return error(HttpStatus.CONFLICT, "Operation concurrente ou contrainte de donnees", Map.of());
  }

  @ExceptionHandler(org.springframework.web.multipart.MaxUploadSizeExceededException.class)
  ResponseEntity<ErrorBody> size() {
    return error(HttpStatus.PAYLOAD_TOO_LARGE, "Fichier limite a 5 Mo", Map.of());
  }

  @ExceptionHandler({
    org.springframework.http.converter.HttpMessageNotReadableException.class,
    org.springframework.web.method.annotation.MethodArgumentTypeMismatchException.class,
    IllegalArgumentException.class,
    org.springframework.web.bind.MissingServletRequestParameterException.class,
    org.springframework.web.multipart.support.MissingServletRequestPartException.class
  })
  ResponseEntity<ErrorBody> invalid() {
    return error(HttpStatus.BAD_REQUEST, "Requete invalide", Map.of());
  }

  @ExceptionHandler(org.springframework.web.servlet.resource.NoResourceFoundException.class)
  ResponseEntity<ErrorBody> missing() {
    return error(HttpStatus.NOT_FOUND, "Ressource introuvable", Map.of());
  }

  @ExceptionHandler(org.springframework.web.HttpRequestMethodNotSupportedException.class)
  ResponseEntity<ErrorBody> method() {
    return error(HttpStatus.METHOD_NOT_ALLOWED, "Methode HTTP non autorisee", Map.of());
  }

  @ExceptionHandler(org.springframework.web.HttpMediaTypeNotSupportedException.class)
  ResponseEntity<ErrorBody> mediaType() {
    return error(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "Type de contenu non pris en charge", Map.of());
  }

  @ExceptionHandler(Exception.class)
  ResponseEntity<ErrorBody> unexpected(Exception e) {
    org.slf4j.LoggerFactory.getLogger(getClass())
        .error("Operation failed: {}", e.getClass().getSimpleName());
    return error(HttpStatus.INTERNAL_SERVER_ERROR, "Erreur interne", Map.of());
  }
}
