package tr.edu.yalova.intibak.transfer;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import tr.edu.yalova.intibak.user.UserService;

/**
 * Ayarlar > Kayıt Türleri. Giriş gerektirir (SecurityConfig: /api/** authenticated). Formdaki "Geçiş türü" listesi de
 * buradan gelir (pasifler hariç; açık kaydın kendi türü pasifse o da gösterilir).
 */
@RestController
@RequestMapping("/api/transfer-types")
public class TransferTypeController {

    private final TransferTypeService service;
    private final UserService userService;

    public TransferTypeController(TransferTypeService service, UserService userService) {
        this.service = service;
        this.userService = userService;
    }

    @GetMapping
    public List<TransferTypeService.View> list() {
        return service.list();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TransferTypeService.View create(@RequestBody TransferTypeService.Input body,
            Authentication authentication) {
        return service.create(body, userService.displayNameOf(authentication));
    }

    @PutMapping("/{id}")
    public TransferTypeService.View update(@PathVariable long id, @RequestBody TransferTypeService.Input body,
            Authentication authentication) {
        return service.update(id, body, userService.displayNameOf(authentication));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable long id) {
        service.delete(id);
    }
}
