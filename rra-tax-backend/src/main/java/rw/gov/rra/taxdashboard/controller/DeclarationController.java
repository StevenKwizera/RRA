package rw.gov.rra.taxdashboard.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import rw.gov.rra.taxdashboard.dto.ApiResponse;
import rw.gov.rra.taxdashboard.dto.DeclarationCreateDto;
import rw.gov.rra.taxdashboard.dto.DeclarationDto;
import rw.gov.rra.taxdashboard.dto.DeclarationUpdateDto;
import rw.gov.rra.taxdashboard.service.DeclarationService;
import rw.gov.rra.taxdashboard.service.DashboardService;

import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/declarations")
public class DeclarationController {

    @Autowired
    private DeclarationService declarationService;

    @Autowired
    private DashboardService dashboardService;

    @GetMapping("/charts/compliance-trends")
    public ResponseEntity<?> getComplianceTrendsChart(@RequestParam(defaultValue = "12") int months) {
        try {
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", dashboardService.getComplianceTrends(months));
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("success", false);
            errorResponse.put("message", "Error retrieving compliance trends: " + e.getMessage());
            return ResponseEntity.badRequest().body(errorResponse);
        }
    }

    @GetMapping("/charts/province-collections")
    public ResponseEntity<?> getProvinceCollectionsChart(@RequestParam(defaultValue = "month") String period) {
        try {
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", dashboardService.getProvinceCollectionRanking(period));
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("success", false);
            errorResponse.put("message", "Error retrieving province collections: " + e.getMessage());
            return ResponseEntity.badRequest().body(errorResponse);
        }
    }

    @GetMapping
    public ResponseEntity<?> getAllDeclarations(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "declarationDate") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir,
            @RequestParam(required = false) String taxType,
            @RequestParam(required = false) String province,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate,
            @RequestParam(required = false) Integer fiscalYear) {

        try {
            // Parse date parameters
            LocalDate parsedStartDate = startDate != null ? LocalDate.parse(startDate) : null;
            LocalDate parsedEndDate = endDate != null ? LocalDate.parse(endDate) : null;

            // Create pageable with sorting
            Sort.Direction direction = sortDir.equalsIgnoreCase("asc") ? Sort.Direction.ASC : Sort.Direction.DESC;
            Pageable pageable = PageRequest.of(page, size, Sort.by(direction, sortBy));

            Page<DeclarationDto> declarations;

            // If no filters provided, get all declarations with pagination
            if (taxType == null && province == null && status == null &&
                parsedStartDate == null && parsedEndDate == null && fiscalYear == null) {
                declarations = declarationService.getAllDeclarations(pageable);
            } else {
                // Use filtered method (note: this doesn't support pagination yet)
                List<DeclarationDto> filteredDeclarations = declarationService.getDeclarationsByFilters(
                        taxType, province, status, parsedStartDate, parsedEndDate, fiscalYear);

                // For now, return filtered results without pagination
                // TODO: Implement proper paginated filtering
                declarations = new PageImpl<>(filteredDeclarations, pageable, filteredDeclarations.size());
            }

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", declarations.getContent());
            response.put("currentPage", declarations.getNumber());
            response.put("totalItems", declarations.getTotalElements());
            response.put("totalPages", declarations.getTotalPages());
            response.put("pageSize", declarations.getSize());
            response.put("hasNext", declarations.hasNext());
            response.put("hasPrevious", declarations.hasPrevious());

            return ResponseEntity.ok(response);

        } catch (Exception e) {
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("success", false);
            errorResponse.put("message", "Error retrieving declarations: " + e.getMessage());
            return ResponseEntity.badRequest().body(errorResponse);
        }
    }

    @GetMapping("/late")
    public ResponseEntity<?> getLateDeclarations(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size) {

        try {
            Page<DeclarationDto> declarations = declarationService.getLateDeclarations(page, size);

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", declarations.getContent());
            response.put("currentPage", declarations.getNumber());
            response.put("totalItems", declarations.getTotalElements());
            response.put("totalPages", declarations.getTotalPages());

            return ResponseEntity.ok(response);

        } catch (Exception e) {
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("success", false);
            errorResponse.put("message", "Error retrieving late declarations: " + e.getMessage());
            return ResponseEntity.badRequest().body(errorResponse);
        }
    }

    @GetMapping("/compliance-rate")
    public ResponseEntity<?> getComplianceRate(
            @RequestParam(required = false) Integer year,
            @RequestParam(required = false) String province) {

        try {
            System.out.println("DeclarationController: Calculating compliance rate for year=" + year + ", province=" + province);
            double complianceRate = declarationService.getComplianceRate(year, province);
            System.out.println("DeclarationController: Compliance rate calculated: " + complianceRate);

            Map<String, Object> data = new HashMap<>();
            data.put("complianceRate", String.format("%.1f", complianceRate));
            data.put("year", year);
            data.put("province", province);

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", data);

            return ResponseEntity.ok(response);

        } catch (Exception e) {
            System.err.println("DeclarationController: Exception in getComplianceRate: " + e.getMessage());
            e.printStackTrace();
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("success", false);
            errorResponse.put("message", "Error calculating compliance rate: " + (e.getMessage() != null ? e.getMessage() : "Unknown error"));
            return ResponseEntity.badRequest().body(errorResponse);
        }
    }

    @GetMapping("/summary")
    public ResponseEntity<?> getSummary(
            @RequestParam(required = false) String taxType,
            @RequestParam(required = false) String province,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate,
            @RequestParam(required = false) Integer fiscalYear) {
        try {
            LocalDate parsedStartDate = startDate != null ? LocalDate.parse(startDate) : null;
            LocalDate parsedEndDate = endDate != null ? LocalDate.parse(endDate) : null;

            Map<String, Object> summary = declarationService.getSummary(
                    taxType, province, status, parsedStartDate, parsedEndDate, fiscalYear);

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", summary);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("success", false);
            errorResponse.put("message", "Error retrieving declaration summary: " + (e.getMessage() != null ? e.getMessage() : "Unknown error"));
            return ResponseEntity.badRequest().body(errorResponse);
        }
    }

    @GetMapping("/total-amount")
    public ResponseEntity<?> getTotalDeclaredAmount(
            @RequestParam(required = false) String taxType,
            @RequestParam(required = false) String province,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate,
            @RequestParam(required = false) Integer fiscalYear) {
        try {
            LocalDate parsedStartDate = startDate != null ? LocalDate.parse(startDate) : null;
            LocalDate parsedEndDate = endDate != null ? LocalDate.parse(endDate) : null;

            var totalDeclaredAmount = declarationService.getTotalDeclaredAmount(
                    taxType, province, status, parsedStartDate, parsedEndDate, fiscalYear);

            Map<String, Object> data = new HashMap<>();
            data.put("totalDeclaredAmount", totalDeclaredAmount.toPlainString());
            data.put("taxType", taxType);
            data.put("province", province);
            data.put("status", status);
            data.put("startDate", parsedStartDate != null ? parsedStartDate.toString() : null);
            data.put("endDate", parsedEndDate != null ? parsedEndDate.toString() : null);
            data.put("fiscalYear", fiscalYear);

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", data);

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("success", false);
            errorResponse.put("message", "Error calculating total declared amount: " + (e.getMessage() != null ? e.getMessage() : "Unknown error"));
            return ResponseEntity.badRequest().body(errorResponse);
        }
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<DeclarationDto>> getDeclarationById(@PathVariable Long id) {
        try {
            DeclarationDto declaration = declarationService.getDeclarationById(id);
            if (declaration == null) {
                return ResponseEntity.notFound().build();
            }

            return ResponseEntity.ok(ApiResponse.<DeclarationDto>builder()
                    .success(true)
                    .data(declaration)
                    .build());

        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.<DeclarationDto>builder()
                    .success(false)
                    .message("Error retrieving declaration: " + e.getMessage())
                    .build());
        }
    }

    @PreAuthorize("hasRole('MANAGER')")
    @PostMapping
    public ResponseEntity<ApiResponse<DeclarationDto>> createDeclaration(
            @Valid @RequestBody DeclarationCreateDto createDto) {

        try {
            DeclarationDto declaration = declarationService.createDeclaration(createDto);
            return ResponseEntity.ok(ApiResponse.<DeclarationDto>builder()
                    .success(true)
                    .message("Declaration created successfully")
                    .data(declaration)
                    .build());

        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.<DeclarationDto>builder()
                    .success(false)
                    .message("Error creating declaration: " + e.getMessage())
                    .build());
        }
    }

    @PreAuthorize("hasRole('MANAGER')")
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<DeclarationDto>> updateDeclaration(
            @PathVariable Long id,
            @Valid @RequestBody DeclarationUpdateDto updateDto) {

        try {
            DeclarationDto declaration = declarationService.updateDeclaration(id, updateDto);
            if (declaration == null) {
                return ResponseEntity.notFound().build();
            }

            return ResponseEntity.ok(ApiResponse.<DeclarationDto>builder()
                    .success(true)
                    .message("Declaration updated successfully")
                    .data(declaration)
                    .build());

        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.<DeclarationDto>builder()
                    .success(false)
                    .message("Error updating declaration: " + e.getMessage())
                    .build());
        }
    }

    @PreAuthorize("hasRole('MANAGER')")
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteDeclaration(@PathVariable Long id) {
        try {
            boolean deleted = declarationService.deleteDeclaration(id);
            if (!deleted) {
                return ResponseEntity.notFound().build();
            }

            return ResponseEntity.ok(ApiResponse.<Void>builder()
                    .success(true)
                    .message("Declaration deleted successfully")
                    .build());

        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.<Void>builder()
                    .success(false)
                    .message("Error deleting declaration: " + e.getMessage())
                    .build());
        }
    }
}
