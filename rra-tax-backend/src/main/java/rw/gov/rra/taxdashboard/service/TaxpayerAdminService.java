package rw.gov.rra.taxdashboard.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import rw.gov.rra.taxdashboard.entity.AuditCase;
import rw.gov.rra.taxdashboard.entity.TaxCollection;
import rw.gov.rra.taxdashboard.entity.TaxDeclaration;
import rw.gov.rra.taxdashboard.repository.AuditCaseRepository;
import rw.gov.rra.taxdashboard.repository.TaxCollectionRepository;
import rw.gov.rra.taxdashboard.repository.TaxDeclarationRepository;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class TaxpayerAdminService {

    @Autowired
    private TaxCollectionRepository taxCollectionRepository;

    @Autowired
    private TaxDeclarationRepository taxDeclarationRepository;

    @Autowired
    private AuditCaseRepository auditCaseRepository;

    public List<Map<String, Object>> getTaxpayerRegistry(String query) {
        Map<String, TaxpayerAggregate> aggregates = loadAggregates();
        return aggregates.values().stream()
                .filter(item -> matchesQuery(item, query))
                .sorted(Comparator.comparing(TaxpayerAggregate::getLastActivity, Comparator.nullsLast(Comparator.reverseOrder()))
                        .thenComparing(TaxpayerAggregate::getTaxpayerName, Comparator.nullsLast(String::compareToIgnoreCase)))
                .map(this::toSummaryMap)
                .collect(Collectors.toList());
    }

    public Map<String, Object> getTaxpayerProfile(String taxpayerId) {
        if (taxpayerId == null || taxpayerId.isBlank()) {
            return Map.of("success", false, "message", "taxpayerId is required");
        }

        Map<String, TaxpayerAggregate> aggregates = loadAggregates();
        TaxpayerAggregate aggregate = aggregates.get(taxpayerId);
        if (aggregate == null) {
            return Map.of("success", false, "message", "Taxpayer not found");
        }

        Map<String, Object> profile = new LinkedHashMap<>();
        profile.put("taxpayerId", aggregate.getTaxpayerId());
        profile.put("taxpayerName", aggregate.getTaxpayerName());
        profile.put("totalCollected", aggregate.getTotalCollected());
        profile.put("totalDeclared", aggregate.getTotalDeclared());
        profile.put("totalCollections", aggregate.getCollections().size());
        profile.put("totalDeclarations", aggregate.getDeclarations().size());
        profile.put("lateDeclarations", aggregate.getDeclarations().stream().filter(d -> Boolean.TRUE.equals(d.get("isLate"))).count());
        profile.put("auditCases", aggregate.getAudits().size());
        profile.put("currentAuditCases", aggregate.getAudits().stream()
                .filter(a -> {
                    String status = String.valueOf(a.get("status"));
                    return "SCHEDULED".equals(status)
                            || "IN_PROGRESS".equals(status)
                            || "PENDING_INFO".equals(status)
                            || "REVIEW".equals(status);
                })
                .count());
        profile.put("riskLevels", aggregate.getAudits().stream()
                .map(a -> Optional.ofNullable(String.valueOf(a.get("riskLevel"))).filter(value -> !"null".equals(value)).orElse("UNKNOWN"))
                .distinct()
                .toList());
        profile.put("taxTypes", aggregate.getTaxTypes().stream().distinct().toList());
        profile.put("provinces", aggregate.getProvinces().stream().distinct().toList());
        profile.put("lastActivity", aggregate.getLastActivity() != null ? aggregate.getLastActivity().toString() : null);
        profile.put("collections", aggregate.getCollections());
        profile.put("declarations", aggregate.getDeclarations());
        profile.put("audits", aggregate.getAudits());
        return profile;
    }

    private Map<String, TaxpayerAggregate> loadAggregates() {
        Map<String, TaxpayerAggregate> aggregates = new HashMap<>();

        taxCollectionRepository.findAll().forEach(collection -> {
            if (isBlank(collection.getTaxpayerId())) {
                return;
            }
            TaxpayerAggregate aggregate = aggregates.computeIfAbsent(collection.getTaxpayerId(), this::createAggregate);
            aggregate.setTaxpayerName(firstNonBlank(aggregate.getTaxpayerName(), collection.getTaxpayerName(), collection.getTaxpayerId()));
            aggregate.getCollections().add(toCollectionMap(collection));
            aggregate.getTaxTypes().add(Optional.ofNullable(collection.getTaxType()).map(Enum::name).orElse("UNKNOWN"));
            addProvince(aggregate, collection.getProvince());
            aggregate.setTotalCollected(aggregate.getTotalCollected().add(Optional.ofNullable(collection.getAmount()).orElse(BigDecimal.ZERO)));
            aggregate.touch(collection.getCollectionDate() != null ? collection.getCollectionDate().atStartOfDay() : null);
        });

        taxDeclarationRepository.findAll().forEach(declaration -> {
            if (isBlank(declaration.getTaxpayerId())) {
                return;
            }
            TaxpayerAggregate aggregate = aggregates.computeIfAbsent(declaration.getTaxpayerId(), this::createAggregate);
            aggregate.setTaxpayerName(firstNonBlank(aggregate.getTaxpayerName(), declaration.getTaxpayerName(), declaration.getTaxpayerId()));
            aggregate.getDeclarations().add(toDeclarationMap(declaration));
            aggregate.getTaxTypes().add(Optional.ofNullable(declaration.getTaxType()).map(Enum::name).orElse("UNKNOWN"));
            addProvince(aggregate, declaration.getProvince());
            aggregate.setTotalDeclared(aggregate.getTotalDeclared().add(Optional.ofNullable(declaration.getDeclaredAmount()).orElse(BigDecimal.ZERO)));
            aggregate.touch(declaration.getDeclarationDate() != null ? declaration.getDeclarationDate().atStartOfDay() : null);
        });

        auditCaseRepository.findAll().forEach(audit -> {
            if (isBlank(audit.getTaxpayerId())) {
                return;
            }
            TaxpayerAggregate aggregate = aggregates.computeIfAbsent(audit.getTaxpayerId(), this::createAggregate);
            aggregate.setTaxpayerName(firstNonBlank(aggregate.getTaxpayerName(), audit.getTaxpayerName(), audit.getTaxpayerId()));
            aggregate.getAudits().add(toAuditMap(audit));
            aggregate.touch(audit.getStartDate() != null ? audit.getStartDate().atStartOfDay() : null);
        });

        return aggregates;
    }

    private Map<String, Object> toSummaryMap(TaxpayerAggregate aggregate) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("taxpayerId", aggregate.getTaxpayerId());
        map.put("taxpayerName", aggregate.getTaxpayerName());
        map.put("totalCollections", aggregate.getCollections().size());
        map.put("totalDeclarations", aggregate.getDeclarations().size());
        map.put("lateDeclarations", aggregate.getDeclarations().stream().filter(d -> Boolean.TRUE.equals(d.get("isLate"))).count());
        map.put("auditCases", aggregate.getAudits().size());
        map.put("totalCollected", aggregate.getTotalCollected());
        map.put("totalDeclared", aggregate.getTotalDeclared());
        map.put("taxTypes", aggregate.getTaxTypes().stream().distinct().collect(Collectors.toList()));
        map.put("provinces", aggregate.getProvinces().stream().distinct().collect(Collectors.toList()));
        map.put("lastActivity", aggregate.getLastActivity() != null ? aggregate.getLastActivity().toString() : null);
        return map;
    }

    private Map<String, Object> toCollectionMap(TaxCollection collection) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", collection.getId());
        map.put("taxType", collection.getTaxType() != null ? collection.getTaxType().name() : null);
        map.put("amount", collection.getAmount());
        map.put("collectionDate", collection.getCollectionDate());
        map.put("taxpayerId", collection.getTaxpayerId());
        map.put("taxpayerName", collection.getTaxpayerName());
        map.put("province", collection.getProvince());
        map.put("district", collection.getDistrict());
        map.put("sector", collection.getSector());
        map.put("paymentMethod", collection.getPaymentMethod());
        map.put("status", collection.getStatus() != null ? collection.getStatus().name() : null);
        map.put("transactionReference", collection.getTransactionReference());
        map.put("fiscalYear", collection.getFiscalYear());
        map.put("fiscalQuarter", collection.getFiscalQuarter());
        map.put("fiscalMonth", collection.getFiscalMonth());
        map.put("published", collection.getPublished());
        return map;
    }

    private Map<String, Object> toDeclarationMap(TaxDeclaration declaration) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", declaration.getId());
        map.put("declarationNumber", declaration.getDeclarationNumber());
        map.put("taxType", declaration.getTaxType() != null ? declaration.getTaxType().name() : null);
        map.put("declaredAmount", declaration.getDeclaredAmount());
        map.put("declarationDate", declaration.getDeclarationDate());
        map.put("dueDate", declaration.getDueDate());
        map.put("submissionDate", declaration.getSubmissionDate());
        map.put("taxpayerId", declaration.getTaxpayerId());
        map.put("taxpayerName", declaration.getTaxpayerName());
        map.put("province", declaration.getProvince());
        map.put("district", declaration.getDistrict());
        map.put("status", declaration.getStatus() != null ? declaration.getStatus().name() : null);
        map.put("isLate", declaration.getIsLate());
        map.put("lateDays", declaration.getLateDays());
        map.put("penaltyAmount", declaration.getPenaltyAmount());
        map.put("fiscalYear", declaration.getFiscalYear());
        map.put("fiscalQuarter", declaration.getFiscalQuarter());
        map.put("fiscalMonth", declaration.getFiscalMonth());
        map.put("remarks", declaration.getRemarks());
        return map;
    }

    private Map<String, Object> toAuditMap(AuditCase audit) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", audit.getId());
        map.put("caseId", audit.getCaseId());
        map.put("taxpayerId", audit.getTaxpayerId());
        map.put("taxpayerName", audit.getTaxpayerName());
        map.put("auditType", audit.getAuditType() != null ? audit.getAuditType().name() : null);
        map.put("riskLevel", audit.getRiskLevel() != null ? audit.getRiskLevel().name() : null);
        map.put("status", audit.getStatus() != null ? audit.getStatus().name() : null);
        map.put("startDate", audit.getStartDate());
        map.put("expectedEndDate", audit.getExpectedEndDate());
        map.put("actualEndDate", audit.getActualEndDate());
        map.put("auditorName", audit.getAuditorName());
        map.put("detectedDiscrepancy", audit.getDetectedDiscrepancy());
        map.put("published", audit.getPublished());
        return map;
    }

    private TaxpayerAggregate createAggregate(String taxpayerId) {
        return new TaxpayerAggregate(taxpayerId);
    }

    private void addProvince(TaxpayerAggregate aggregate, String province) {
        if (province != null && !province.isBlank()) {
            aggregate.getProvinces().add(province);
        }
    }

    private boolean matchesQuery(TaxpayerAggregate aggregate, String query) {
        if (query == null || query.isBlank()) {
            return true;
        }
        String needle = query.toLowerCase();
        return contains(aggregate.getTaxpayerId(), needle)
                || contains(aggregate.getTaxpayerName(), needle)
                || aggregate.getTaxTypes().stream().anyMatch(type -> contains(type, needle))
                || aggregate.getProvinces().stream().anyMatch(province -> contains(province, needle));
    }

    private boolean contains(String value, String needle) {
        return value != null && value.toLowerCase().contains(needle);
    }

    private String firstNonBlank(String... values) {
        for (String value : values) {
            if (value != null && !value.isBlank()) {
                return value;
            }
        }
        return null;
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    private static class TaxpayerAggregate {
        private final String taxpayerId;
        private String taxpayerName;
        private final List<Map<String, Object>> collections = new ArrayList<>();
        private final List<Map<String, Object>> declarations = new ArrayList<>();
        private final List<Map<String, Object>> audits = new ArrayList<>();
        private final List<String> taxTypes = new ArrayList<>();
        private final List<String> provinces = new ArrayList<>();
        private BigDecimal totalCollected = BigDecimal.ZERO;
        private BigDecimal totalDeclared = BigDecimal.ZERO;
        private java.time.LocalDateTime lastActivity;

        private TaxpayerAggregate(String taxpayerId) {
            this.taxpayerId = taxpayerId;
        }

        public String getTaxpayerId() {
            return taxpayerId;
        }

        public String getTaxpayerName() {
            return taxpayerName;
        }

        public void setTaxpayerName(String taxpayerName) {
            this.taxpayerName = taxpayerName;
        }

        public List<Map<String, Object>> getCollections() {
            return collections;
        }

        public List<Map<String, Object>> getDeclarations() {
            return declarations;
        }

        public List<Map<String, Object>> getAudits() {
            return audits;
        }

        public List<String> getTaxTypes() {
            return taxTypes;
        }

        public List<String> getProvinces() {
            return provinces;
        }

        public BigDecimal getTotalCollected() {
            return totalCollected;
        }

        public void setTotalCollected(BigDecimal totalCollected) {
            this.totalCollected = totalCollected;
        }

        public BigDecimal getTotalDeclared() {
            return totalDeclared;
        }

        public void setTotalDeclared(BigDecimal totalDeclared) {
            this.totalDeclared = totalDeclared;
        }

        public java.time.LocalDateTime getLastActivity() {
            return lastActivity;
        }

        private void touch(java.time.LocalDateTime candidate) {
            if (candidate == null) {
                return;
            }
            if (this.lastActivity == null || candidate.isAfter(this.lastActivity)) {
                this.lastActivity = candidate;
            }
        }
    }
}
