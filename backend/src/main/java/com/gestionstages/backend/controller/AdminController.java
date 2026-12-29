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
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {
  private final UserService users;
  private final StatisticsService statistics;
  private final InternshipService internships;
  private final OfferService offers;
  private final ApplicationService applications;

  @GetMapping("/users")
  public PageView<UserView> users(
      @RequestParam(required = false) String q,
      @RequestParam(required = false) Role role,
      @RequestParam(required = false) AccountStatus status,
      @RequestParam(defaultValue = "0") int page,
      @RequestParam(defaultValue = "20") int size,
      @RequestParam(defaultValue = "id") String sort,
      @RequestParam(defaultValue = "DESC") String direction) {
    return users.list(q, role, status, SearchService.page(page, size, sort, direction));
  }

  @PatchMapping("/users/{id}/status")
  public UserView status(@PathVariable Long id, @Valid @RequestBody AccountDecision r) {
    return users.decision(id, r.status());
  }

  @PostMapping("/supervisors")
  @ResponseStatus(HttpStatus.CREATED)
  public UserView supervisor(@Valid @RequestBody Register r) {
    return users.supervisor(r);
  }

  @GetMapping("/offers")
  public PageView<OfferView> offers(
      @RequestParam(required = false) OfferStatus status,
      @RequestParam(defaultValue = "0") int page,
      @RequestParam(defaultValue = "20") int size,
      @RequestParam(defaultValue = "id") String sort,
      @RequestParam(defaultValue = "DESC") String direction) {
    return offers.list(
        null, null, null, status, false, SearchService.page(page, size, sort, direction));
  }

  @PatchMapping("/offers/{id}/status")
  public OfferView offerDecision(@PathVariable Long id, @Valid @RequestBody OfferDecision r) {
    return offers.decision(id, r.status());
  }

  @GetMapping("/applications")
  public PageView<ApplicationView> applications(
      @RequestParam(required = false) ApplicationStatus status,
      @RequestParam(defaultValue = "0") int page,
      @RequestParam(defaultValue = "20") int size,
      @RequestParam(defaultValue = "id") String sort,
      @RequestParam(defaultValue = "DESC") String direction) {
    return applications.list(status, null, SearchService.page(page, size, sort, direction));
  }

  @PatchMapping("/internships/{id}/supervisor")
  public InternshipView assign(@PathVariable Long id, @Valid @RequestBody Assignment r) {
    return internships.assign(id, r.supervisorId());
  }

  @GetMapping("/statistics")
  public java.util.Map<String, Long> statistics() {
    return statistics.get();
  }
}
