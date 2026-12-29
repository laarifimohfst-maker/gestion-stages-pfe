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
@RequestMapping("/api/internships")
@RequiredArgsConstructor
public class InternshipController {
  private final InternshipService internships;

  @GetMapping
  public PageView<InternshipView> list(
      @RequestParam(required = false) InternshipStatus status,
      @RequestParam(defaultValue = "0") int page,
      @RequestParam(defaultValue = "20") int size,
      @RequestParam(defaultValue = "id") String sort,
      @RequestParam(defaultValue = "DESC") String direction) {
    return internships.list(status, SearchService.page(page, size, sort, direction));
  }

  @GetMapping("/{id}")
  public InternshipView get(@PathVariable Long id) {
    return internships.get(id);
  }

  @PatchMapping("/{id}/status")
  public InternshipView status(@PathVariable Long id, @Valid @RequestBody InternshipDecision r) {
    return internships.status(id, r.status());
  }

  @GetMapping("/{id}/follow-ups")
  public PageView<FollowUpView> observations(
      @PathVariable Long id,
      @RequestParam(defaultValue = "0") int page,
      @RequestParam(defaultValue = "20") int size,
      @RequestParam(defaultValue = "id") String sort,
      @RequestParam(defaultValue = "DESC") String direction) {
    return internships.observations(id, SearchService.page(page, size, sort, direction));
  }

  @PostMapping("/{id}/follow-ups")
  @ResponseStatus(HttpStatus.CREATED)
  public FollowUpView observe(@PathVariable Long id, @Valid @RequestBody Observation r) {
    return internships.observe(id, r.observation());
  }
}
