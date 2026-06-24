package rw.gov.rra.taxdashboard.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import rw.gov.rra.taxdashboard.dto.DeclarationCreateDto;
import rw.gov.rra.taxdashboard.dto.DeclarationDto;
import rw.gov.rra.taxdashboard.dto.DeclarationUpdateDto;
import rw.gov.rra.taxdashboard.entity.TaxDeclaration;
import rw.gov.rra.taxdashboard.repository.TaxDeclarationRepository;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Optional;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@Transactional
public class DeclarationService {

    @Autowired
    private TaxDeclarationRepository declarationRepository;

    public Page<DeclarationDto> getAllDeclarations(Pageable pageable) {
        Page<TaxDeclaration> declarations = declarationRepository.findAll(pageable);
        return declarations.map(DeclarationDto::fromEntity);
    }

    public Page<DeclarationDto> getLateDeclarations(int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "declarationDate"));
        Page<TaxDeclaration> declarations = declarationRepository.findByIsLateTrue(pageable);
        return declarations.map(DeclarationDto::fromEntity);
    }

    public List<DeclarationDto> getDeclarationsByFilters(String taxType, String province,
                                                      String status, LocalDate startDate,
                                                      LocalDate endDate, Integer fiscalYear) {
        return filterDeclarations(taxType, province, status, startDate, endDate, fiscalYear).stream()
                .map(DeclarationDto::fromEntity)
                .collect(Collectors.toList());
    }

    public DeclarationDto getDeclarationById(Long id) {
        Optional<TaxDeclaration> declaration = declarationRepository.findById(id);
        return declaration.map(DeclarationDto::fromEntity).orElse(null);
    }

    public DeclarationDto createDeclaration(DeclarationCreateDto createDto) {
        TaxDeclaration declaration = new TaxDeclaration();
        declaration.setDeclarationNumber(createDto.getDeclarationNumber());
        declaration.setTaxpayerId(createDto.getTaxpayerId());
        declaration.setTaxpayerName(createDto.getTaxpayerName());
        declaration.setTaxType(createDto.getTaxType());
        declaration.setDeclaredAmount(createDto.getDeclaredAmount());
        declaration.setDeclarationDate(createDto.getDeclarationDate());
        declaration.setDueDate(createDto.getDueDate());
        declaration.setSubmissionDate(createDto.getSubmissionDate());
        declaration.setStatus(createDto.getStatus());
        declaration.setProvince(createDto.getProvince());
        declaration.setDistrict(createDto.getDistrict());
        declaration.setFiscalYear(createDto.getFiscalYear());
        declaration.setFiscalQuarter(createDto.getFiscalQuarter());
        declaration.setFiscalMonth(createDto.getFiscalMonth());
        declaration.setRemarks(createDto.getRemarks());

        // Calculate late status and penalty
        calculateLateStatusAndPenalty(declaration);

        TaxDeclaration savedDeclaration = declarationRepository.save(declaration);
        return DeclarationDto.fromEntity(savedDeclaration);
    }

    public DeclarationDto updateDeclaration(Long id, DeclarationUpdateDto updateDto) {
        Optional<TaxDeclaration> optionalDeclaration = declarationRepository.findById(id);
        if (optionalDeclaration.isEmpty()) {
            return null;
        }

        TaxDeclaration declaration = optionalDeclaration.get();

        // Update fields if provided
        if (updateDto.getDeclarationNumber() != null) {
            declaration.setDeclarationNumber(updateDto.getDeclarationNumber());
        }
        if (updateDto.getTaxpayerId() != null) {
            declaration.setTaxpayerId(updateDto.getTaxpayerId());
        }
        if (updateDto.getTaxpayerName() != null) {
            declaration.setTaxpayerName(updateDto.getTaxpayerName());
        }
        if (updateDto.getTaxType() != null) {
            declaration.setTaxType(updateDto.getTaxType());
        }
        if (updateDto.getDeclaredAmount() != null) {
            declaration.setDeclaredAmount(updateDto.getDeclaredAmount());
        }
        if (updateDto.getDeclarationDate() != null) {
            declaration.setDeclarationDate(updateDto.getDeclarationDate());
        }
        if (updateDto.getDueDate() != null) {
            declaration.setDueDate(updateDto.getDueDate());
        }
        if (updateDto.getSubmissionDate() != null) {
            declaration.setSubmissionDate(updateDto.getSubmissionDate());
        }
        if (updateDto.getStatus() != null) {
            declaration.setStatus(updateDto.getStatus());
        }
        if (updateDto.getProvince() != null) {
            declaration.setProvince(updateDto.getProvince());
        }
        if (updateDto.getDistrict() != null) {
            declaration.setDistrict(updateDto.getDistrict());
        }
        if (updateDto.getFiscalYear() != null) {
            declaration.setFiscalYear(updateDto.getFiscalYear());
        }
        if (updateDto.getFiscalQuarter() != null) {
            declaration.setFiscalQuarter(updateDto.getFiscalQuarter());
        }
        if (updateDto.getFiscalMonth() != null) {
            declaration.setFiscalMonth(updateDto.getFiscalMonth());
        }
        if (updateDto.getRemarks() != null) {
            declaration.setRemarks(updateDto.getRemarks());
        }

        // Recalculate late status and penalty
        calculateLateStatusAndPenalty(declaration);

        TaxDeclaration savedDeclaration = declarationRepository.save(declaration);
        return DeclarationDto.fromEntity(savedDeclaration);
    }

    public boolean deleteDeclaration(Long id) {
        if (declarationRepository.existsById(id)) {
            declarationRepository.deleteById(id);
            return true;
        }
        return false;
    }

    public double getComplianceRate(Integer year, String province) {
        System.out.println("DeclarationService: Getting compliance rate for year=" + year + ", province=" + province);
        List<TaxDeclaration> declarations;

        try {
            declarations = filterDeclarations(null, province, null, null, null, year);
            System.out.println("DeclarationService: Found " + declarations.size() + " declarations");
        } catch (Exception e) {
            System.err.println("DeclarationService: Error retrieving or filtering declarations: " + e.getMessage());
            e.printStackTrace();
            throw new RuntimeException("Failed to retrieve declarations from database", e);
        }

        if (declarations.isEmpty()) {
            System.out.println("DeclarationService: No declarations found for the given criteria");
            return 0.0;
        }

        try {
            long timelyDeclarations = declarations.stream()
                    .filter(d -> d.getIsLate() == null || !d.getIsLate())
                    .count();

            double complianceRate = (double) timelyDeclarations / declarations.size() * 100;
            System.out.println("DeclarationService: Calculated compliance rate: " + complianceRate + "% (" + timelyDeclarations + "/" + declarations.size() + " timely declarations)");

            return complianceRate;
        } catch (Exception e) {
            System.err.println("DeclarationService: Error calculating compliance rate: " + e.getMessage());
            e.printStackTrace();
            throw new RuntimeException("Failed to calculate compliance rate", e);
        }
    }

    public BigDecimal getTotalDeclaredAmount(String taxType, String province, String status,
                                             LocalDate startDate, LocalDate endDate, Integer fiscalYear) {
        List<TaxDeclaration> declarations = filterDeclarations(taxType, province, status, startDate, endDate, fiscalYear);
        return declarations.stream()
                .map(TaxDeclaration::getDeclaredAmount)
                .filter(amount -> amount != null)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    public Map<String, Object> getSummary(String taxType, String province, String status,
                                          LocalDate startDate, LocalDate endDate, Integer fiscalYear) {
        List<TaxDeclaration> declarations = filterDeclarations(taxType, province, status, startDate, endDate, fiscalYear);

        long totalDeclarations = declarations.size();
        long vatDeclarations = declarations.stream().filter(d -> d.getTaxType() == rw.gov.rra.taxdashboard.entity.TaxCollection.TaxType.VAT).count();
        long incomeTaxDeclarations = declarations.stream().filter(d -> d.getTaxType() == rw.gov.rra.taxdashboard.entity.TaxCollection.TaxType.INCOME_TAX).count();
        long corporateTaxDeclarations = declarations.stream().filter(d -> d.getTaxType() == rw.gov.rra.taxdashboard.entity.TaxCollection.TaxType.CORPORATE_TAX).count();
        long customsDeclarations = declarations.stream().filter(d -> d.getTaxType() == rw.gov.rra.taxdashboard.entity.TaxCollection.TaxType.CUSTOMS_DUTY).count();
        long approvedCount = declarations.stream().filter(d -> d.getStatus() == TaxDeclaration.DeclarationStatus.APPROVED).count();
        long underReviewCount = declarations.stream().filter(d -> d.getStatus() == TaxDeclaration.DeclarationStatus.UNDER_REVIEW).count();
        long pendingCount = declarations.stream().filter(d -> d.getStatus() == TaxDeclaration.DeclarationStatus.PENDING).count();
        long lateCount = declarations.stream().filter(d -> Boolean.TRUE.equals(d.getIsLate())).count();
        long timelyCount = declarations.stream().filter(d -> d.getIsLate() == null || !d.getIsLate()).count();

        BigDecimal totalDeclaredAmount = declarations.stream()
                .map(d -> d.getDeclaredAmount() != null ? d.getDeclaredAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal averageDeclaredAmount = totalDeclarations > 0
                ? totalDeclaredAmount.divide(BigDecimal.valueOf(totalDeclarations), 2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;

        double complianceRate = totalDeclarations > 0
                ? (double) timelyCount / totalDeclarations * 100
                : 0.0;

        Map<String, Long> provinceCounts = declarations.stream()
                .collect(Collectors.groupingBy(
                        declaration -> declaration.getProvince() == null || declaration.getProvince().isBlank()
                                ? "Unspecified"
                                : declaration.getProvince(),
                        Collectors.counting()));

        Map<String, BigDecimal> provinceAmounts = declarations.stream()
                .collect(Collectors.groupingBy(
                        declaration -> declaration.getProvince() == null || declaration.getProvince().isBlank()
                                ? "Unspecified"
                                : declaration.getProvince(),
                        Collectors.reducing(
                                BigDecimal.ZERO,
                                declaration -> declaration.getDeclaredAmount() != null ? declaration.getDeclaredAmount() : BigDecimal.ZERO,
                                BigDecimal::add)));

        List<Map<String, Object>> provinceBreakdown = provinceCounts.entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue(Comparator.reverseOrder())
                        .thenComparing(Map.Entry.comparingByKey()))
                .map(entry -> {
                    String provinceName = entry.getKey();
                    long provinceTotal = entry.getValue();
                    long provinceTimely = declarations.stream()
                            .filter(d -> {
                                String currentProvinceName = d.getProvince() == null || d.getProvince().isBlank()
                                        ? "Unspecified"
                                        : d.getProvince();
                                return provinceName.equals(currentProvinceName) && (d.getIsLate() == null || !d.getIsLate());
                            })
                            .count();
                    long provinceLate = declarations.stream()
                            .filter(d -> {
                                String currentProvinceName = d.getProvince() == null || d.getProvince().isBlank()
                                        ? "Unspecified"
                                        : d.getProvince();
                                return provinceName.equals(currentProvinceName) && Boolean.TRUE.equals(d.getIsLate());
                            })
                            .count();
                    Map<String, Object> provinceData = new HashMap<>();
                    provinceData.put("province", provinceName);
                    provinceData.put("totalDeclarations", provinceTotal);
                    provinceData.put("timelyDeclarations", provinceTimely);
                    provinceData.put("lateDeclarations", provinceLate);
                    provinceData.put("totalDeclaredAmount", provinceAmounts.getOrDefault(provinceName, BigDecimal.ZERO).toPlainString());
                    provinceData.put("complianceRate", provinceTotal > 0 ? (double) provinceTimely / provinceTotal * 100 : 0.0);
                    return provinceData;
                })
                .collect(Collectors.toList());

        Map<String, Object> topProvince = provinceBreakdown.stream()
                .findFirst()
                .orElse(null);

        Map<String, Object> summary = new HashMap<>();
        summary.put("totalDeclarations", totalDeclarations);
        summary.put("vatDeclarations", vatDeclarations);
        summary.put("incomeTaxDeclarations", incomeTaxDeclarations);
        summary.put("corporateTaxDeclarations", corporateTaxDeclarations);
        summary.put("customsDeclarations", customsDeclarations);
        summary.put("approvedCount", approvedCount);
        summary.put("underReviewCount", underReviewCount);
        summary.put("pendingCount", pendingCount);
        summary.put("lateCount", lateCount);
        summary.put("timelyCount", timelyCount);
        summary.put("totalDeclaredAmount", totalDeclaredAmount.toPlainString());
        summary.put("averageDeclaredAmount", averageDeclaredAmount.toPlainString());
        summary.put("complianceRate", String.format("%.1f", complianceRate));
        summary.put("topProvince", topProvince != null ? topProvince.get("province") : null);
        summary.put("provinceBreakdown", provinceBreakdown);
        return summary;
    }

    private List<TaxDeclaration> filterDeclarations(String taxType, String province,
                                                    String status, LocalDate startDate,
                                                    LocalDate endDate, Integer fiscalYear) {
        List<TaxDeclaration> declarations = declarationRepository.findAll();

        return declarations.stream()
                .filter(declaration -> taxType == null || declaration.getTaxType().name().equalsIgnoreCase(taxType))
                .filter(declaration -> province == null || (declaration.getProvince() != null && province.equalsIgnoreCase(declaration.getProvince())))
                .filter(declaration -> status == null || declaration.getStatus().name().equalsIgnoreCase(status))
                .filter(declaration -> startDate == null || !declaration.getDeclarationDate().isBefore(startDate))
                .filter(declaration -> endDate == null || !declaration.getDeclarationDate().isAfter(endDate))
                .filter(declaration -> fiscalYear == null || fiscalYear.equals(declaration.getFiscalYear()))
                .collect(Collectors.toList());
    }

    private void calculateLateStatusAndPenalty(TaxDeclaration declaration) {
        LocalDate submissionDate = declaration.getSubmissionDate() != null ?
                declaration.getSubmissionDate() : LocalDate.now();

        if (submissionDate.isAfter(declaration.getDueDate())) {
            declaration.setIsLate(true);
            declaration.setLateDays((int) ChronoUnit.DAYS.between(declaration.getDueDate(), submissionDate));

            // Calculate penalty (example: 0.5% per day of late amount)
            BigDecimal penaltyRate = BigDecimal.valueOf(0.005); // 0.5% per day
            BigDecimal penalty = declaration.getDeclaredAmount()
                    .multiply(penaltyRate)
                    .multiply(BigDecimal.valueOf(declaration.getLateDays()))
                    .setScale(2, RoundingMode.HALF_UP);
            declaration.setPenaltyAmount(penalty);
        } else {
            declaration.setIsLate(false);
            declaration.setLateDays(0);
            declaration.setPenaltyAmount(BigDecimal.ZERO);
        }
    }
}
