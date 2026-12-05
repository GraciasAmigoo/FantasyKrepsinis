package lt.ktu.fantasy.config;

import lt.ktu.fantasy.vartotojas.BlokavimoPerejimas;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class InterceptoriuKonfiguracija implements WebMvcConfigurer {

    private final BlokavimoPerejimas perejimas;

    public InterceptoriuKonfiguracija(BlokavimoPerejimas perejimas) {
        this.perejimas = perejimas;
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(perejimas)
                .addPathPatterns("/api/**")
                // užblokuotas naudotojas gali prisijungti, atsijungti ir pamatyti savo pranešimą
                .excludePathPatterns("/api/auth/**", "/api/bausmes/mano");
    }
}