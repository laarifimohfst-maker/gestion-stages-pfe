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
@RequestMapping("/api/applications")
@RequiredArgsConstructor
public class ApplicationController {
  private final ApplicationService applications;

  @GetMapping
  public PageView<ApplicationView> list(
      @RequestParam(required = false) ApplicationStatus status,
      @RequestParam(required = false) Long offerId,
      @RequestParam(defaultValue = "0") int page,
      @RequestParam(defaultValue = "20") int size,
      @RequestParam(defaultValue = "id") String sort,
      @RequestParam(defaultValue = "DESC") String direction) {
    return applications.list(status, offerId, SearchService.page(page, size, sort, direction));
  }

  @GetMapping("/{id}")
  public ApplicationView get(@PathVariable Long id) {
    return applications.get(id);
  }

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  public ApplicationView apply(@Valid @RequestBody Apply r) {
    return applications.apply(r);
  }

  @PatchMapping("/{id}/status")
  public ApplicationView status(@PathVariable Long id, @Valid @RequestBody ApplicationDecision r) {
    return applications.decision(id, r.status());
  }
}
