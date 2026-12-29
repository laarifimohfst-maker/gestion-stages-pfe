package com.gestionstages.backend.repository;

import com.gestionstages.backend.entity.InternshipOffer;
import com.gestionstages.backend.enums.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

public interface InternshipOfferRepository
    extends JpaRepository<InternshipOffer, Long>, JpaSpecificationExecutor<InternshipOffer> {
  long countByStatus(OfferStatus status);

  @Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
  @Query("select o from InternshipOffer o where o.id=:id")
  java.util.Optional<InternshipOffer> lockById(@Param("id") Long id);
}
