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
@RequestMapping("/api/offers")
@RequiredArgsConstructor
public class OfferController {
  private final OfferService offers;

  @GetMapping
  public PageView<OfferView> list(
      @RequestParam(required = false) String q,
      @RequestParam(required = false) String location,
      @RequestParam(required = false) String specialization,
      @RequestParam(required = false) OfferStatus status,
      @RequestParam(defaultValue = "false") boolean mine,
      @RequestParam(defaultValue = "0") int page,
      @RequestParam(defaultValue = "20") int size,
      @RequestParam(defaultValue = "id") String sort,
      @RequestParam(defaultValue = "DESC") String direction) {
    return offers.list(
        q, location, specialization, status, mine, SearchService.page(page, size, sort, direction));
  }

  @GetMapping("/{id}")
  public OfferView get(@PathVariable Long id) {
    return offers.get(id);
  }

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  public OfferView create(@Valid @RequestBody Offer r) {
    return offers.create(r);
  }

  @PutMapping("/{id}")
  public OfferView update(@PathVariable Long id, @Valid @RequestBody Offer r) {
    return offers.update(id, r);
  }

  @PostMapping("/{id}/submit")
  public OfferView submit(@PathVariable Long id) {
    return offers.submit(id);
  }

  @PatchMapping("/{id}/status")
  public OfferView status(@PathVariable Long id, @Valid @RequestBody OfferDecision r) {
    return offers.decision(id, r.status());
  }

  @DeleteMapping("/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void delete(@PathVariable Long id) {
    offers.delete(id);
  }
}
