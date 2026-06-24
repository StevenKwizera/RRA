package rw.gov.rra.taxdashboard.controller;

import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import rw.gov.rra.taxdashboard.dto.ApiResponse;
import rw.gov.rra.taxdashboard.dto.KpiCreateDto;
import rw.gov.rra.taxdashboard.dto.KpiDto;
import rw.gov.rra.taxdashboard.dto.KpiUpdateDto;
import rw.gov.rra.taxdashboard.service.KpiService;

import java.util.List;

@RestController
@RequestMapping("/api/kpis")
@PreAuthorize("hasAnyRole('MANAGER', 'ADMINISTRATOR')")
public class KpiController {

    @Autowired
    private KpiService kpiService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<KpiDto>>> getAll() {
        return ResponseEntity.ok(ApiResponse.<List<KpiDto>>builder()
                .success(true)
                .data(kpiService.getAll())
                .build());
    }

    @PostMapping
    @PreAuthorize("hasRole('MANAGER')")
    public ResponseEntity<ApiResponse<KpiDto>> create(@Valid @RequestBody KpiCreateDto createDto) {
        try {
            return ResponseEntity.ok(ApiResponse.<KpiDto>builder()
                    .success(true)
                    .message("KPI created successfully")
                    .data(kpiService.create(createDto))
                    .build());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.<KpiDto>builder()
                    .success(false)
                    .message(e.getMessage())
                    .build());
        }
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('MANAGER')")
    public ResponseEntity<ApiResponse<KpiDto>> update(@PathVariable Long id, @Valid @RequestBody KpiUpdateDto updateDto) {
        try {
            return ResponseEntity.ok(ApiResponse.<KpiDto>builder()
                    .success(true)
                    .message("KPI updated successfully")
                    .data(kpiService.update(id, updateDto))
                    .build());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.<KpiDto>builder()
                    .success(false)
                    .message(e.getMessage())
                    .build());
        }
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('MANAGER')")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        try {
            kpiService.delete(id);
            return ResponseEntity.ok(ApiResponse.<Void>builder()
                    .success(true)
                    .message("KPI deleted successfully")
                    .build());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.<Void>builder()
                    .success(false)
                    .message(e.getMessage())
                    .build());
        }
    }
}
