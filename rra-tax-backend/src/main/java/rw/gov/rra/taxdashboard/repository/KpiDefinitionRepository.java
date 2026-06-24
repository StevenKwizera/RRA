package rw.gov.rra.taxdashboard.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import rw.gov.rra.taxdashboard.entity.KpiDefinition;

import java.util.List;
import java.util.Optional;

@Repository
public interface KpiDefinitionRepository extends JpaRepository<KpiDefinition, Long> {
    List<KpiDefinition> findAllByOrderByUpdatedAtDesc();

    Optional<KpiDefinition> findByNameIgnoreCase(String name);
}
