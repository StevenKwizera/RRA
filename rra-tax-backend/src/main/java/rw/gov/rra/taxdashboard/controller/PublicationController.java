package rw.gov.rra.taxdashboard.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import rw.gov.rra.taxdashboard.entity.AuditCase;
import rw.gov.rra.taxdashboard.entity.TaxCollection;
import rw.gov.rra.taxdashboard.entity.TaxDeclaration;
import rw.gov.rra.taxdashboard.repository.AuditCaseRepository;
import rw.gov.rra.taxdashboard.repository.TaxCollectionRepository;
import rw.gov.rra.taxdashboard.repository.TaxDeclarationRepository;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/publications")
public class PublicationController {

    @Autowired
    private TaxCollectionRepository taxCollectionRepository;

    @Autowired
    private TaxDeclarationRepository taxDeclarationRepository;

    @Autowired
    private AuditCaseRepository auditCaseRepository;

    @GetMapping("/overview")
    @PreAuthorize("hasAnyRole('ADMINISTRATOR', 'MANAGER', 'ANALYST')")
    public ResponseEntity<?> getOverview(@RequestParam(defaultValue = "6") int limit) {
        Map<String, Object> response = new HashMap<>();

        var paidCandidates = taxCollectionRepository.findCandidatesByStatus(
                TaxCollection.CollectionStatus.COMPLETED,
                PageRequest.of(0, limit, Sort.by(Sort.Direction.DESC, "collectionDate"))
        ).getContent();

        var paidPublished = taxCollectionRepository.findPublishedByStatus(
                TaxCollection.CollectionStatus.COMPLETED,
                PageRequest.of(0, limit, Sort.by(Sort.Direction.DESC, "collectionDate"))
        ).getContent();

        var lateCandidates = taxDeclarationRepository.findLateCandidates(
                PageRequest.of(0, limit, Sort.by(Sort.Direction.DESC, "declarationDate"))
        ).getContent();

        var latePublished = taxDeclarationRepository.findLatePublished(
                PageRequest.of(0, limit, Sort.by(Sort.Direction.DESC, "declarationDate"))
        ).getContent();

        var auditCandidates = auditCaseRepository.findCandidates(
                PageRequest.of(0, limit, Sort.by(Sort.Direction.DESC, "createdAt"))
        ).getContent();

        var auditPublished = auditCaseRepository.findPublished(
                PageRequest.of(0, limit, Sort.by(Sort.Direction.DESC, "createdAt"))
        ).getContent();

        response.put("success", true);
        response.put("data", Map.of(
                "paidCandidates", paidCandidates,
                "paidPublished", paidPublished,
                "lateCandidates", lateCandidates,
                "latePublished", latePublished,
                "auditCandidates", auditCandidates,
                "auditPublished", auditPublished
        ));

        return ResponseEntity.ok(response);
    }

    @PatchMapping("/paid/{id}")
    @PreAuthorize("hasAnyRole('MANAGER', 'ANALYST')")
    public ResponseEntity<?> setPaidPublished(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        return togglePublished(id, body, "paid");
    }

    @PatchMapping("/late/{id}")
    @PreAuthorize("hasAnyRole('MANAGER', 'ANALYST')")
    public ResponseEntity<?> setLatePublished(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        return togglePublished(id, body, "late");
    }

    @PatchMapping("/audit/{id}")
    @PreAuthorize("hasAnyRole('MANAGER', 'ANALYST')")
    public ResponseEntity<?> setAuditPublished(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        return togglePublished(id, body, "audit");
    }

    private ResponseEntity<?> togglePublished(Long id, Map<String, Object> body, String type) {
        boolean published = body != null && Boolean.TRUE.equals(body.get("published"));

        try {
            Map<String, Object> response = new HashMap<>();
            switch (type) {
                case "paid" -> {
                    TaxCollection collection = taxCollectionRepository.findById(id).orElse(null);
                    if (collection == null) {
                        return ResponseEntity.badRequest().body(Map.of("success", false, "message", "Tax collection not found"));
                    }
                    collection.setPublished(published);
                    taxCollectionRepository.save(collection);
                    response.put("data", collection);
                }
                case "late" -> {
                    TaxDeclaration declaration = taxDeclarationRepository.findById(id).orElse(null);
                    if (declaration == null) {
                        return ResponseEntity.badRequest().body(Map.of("success", false, "message", "Declaration not found"));
                    }
                    if (!Boolean.TRUE.equals(declaration.getIsLate())) {
                        return ResponseEntity.badRequest().body(Map.of("success", false, "message", "Declaration is not late"));
                    }
                    declaration.setPublished(published);
                    taxDeclarationRepository.save(declaration);
                    response.put("data", declaration);
                }
                case "audit" -> {
                    AuditCase auditCase = auditCaseRepository.findById(id).orElse(null);
                    if (auditCase == null) {
                        return ResponseEntity.badRequest().body(Map.of("success", false, "message", "Audit case not found"));
                    }
                    auditCase.setPublished(published);
                    auditCaseRepository.save(auditCase);
                    response.put("data", auditCase);
                }
                default -> {
                    return ResponseEntity.badRequest().body(Map.of("success", false, "message", "Invalid type"));
                }
            }

            response.put("success", true);
            response.put("message", published ? "Published successfully" : "Unpublished successfully");
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", e.getMessage()));
        }
    }
}
