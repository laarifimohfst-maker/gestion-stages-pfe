package com.gestionstages.backend.service;

import java.util.Set;
import org.springframework.data.domain.*;

public final class SearchService {
  private SearchService() {}

  public static String like(String q) {
    return "%"
        + q.toLowerCase(java.util.Locale.ROOT)
            .replace("\\", "\\\\")
            .replace("%", "\\%")
            .replace("_", "\\_")
        + "%";
  }

  public static Pageable page(int page, int size, String sort, String direction) {
    if (page < 0
        || size < 1
        || size > 100
        || !Set.of("id", "createdAt", "updatedAt").contains(sort))
      throw new IllegalArgumentException("Pagination invalide");
    return PageRequest.of(page, size, Sort.by(Sort.Direction.fromString(direction), sort));
  }
}
