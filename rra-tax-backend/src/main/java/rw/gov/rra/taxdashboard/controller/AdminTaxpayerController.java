package rw.gov.rra.taxdashboard.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import rw.gov.rra.taxdashboard.service.TaxpayerAdminService;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/taxpayers")
@PreAuthorize("hasAnyRole('ADMINISTRATOR', 'MANAGER', 'ANALYST')")
public class AdminTaxpayerController {

    @Autowired
    private TaxpayerAdminService taxpayerAdminService;

    @GetMapping
    public ResponseEntity<Map<String, Object>> getTaxpayers(@RequestParam(required = false) String query) {
        List<Map<String, Object>> taxpayers = taxpayerAdminService.getTaxpayerRegistry(query);
        return ResponseEntity.ok(Map.of(
                "success", true,
                "data", taxpayers,
                "totalItems", taxpayers.size()
        ));
    }

    @GetMapping("/{taxpayerId}")
    public ResponseEntity<Map<String, Object>> getTaxpayer(@PathVariable String taxpayerId) {
        Map<String, Object> profile = taxpayerAdminService.getTaxpayerProfile(taxpayerId);
        if (Boolean.FALSE.equals(profile.get("success"))) {
            return ResponseEntity.badRequest().body(profile);
        }
        return ResponseEntity.ok(Map.of(
                "success", true,
                "data", profile
        ));
    }
}
