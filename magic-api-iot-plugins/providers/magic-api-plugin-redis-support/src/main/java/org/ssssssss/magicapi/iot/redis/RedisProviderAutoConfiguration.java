package org.ssssssss.magicapi.iot.redis;

import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.core.env.Environment;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.connection.RedisPassword;
import org.springframework.data.redis.connection.RedisStandaloneConfiguration;
import org.springframework.data.redis.connection.lettuce.LettuceConnectionFactory;
import org.springframework.data.redis.core.StringRedisTemplate;

@AutoConfiguration
@ConditionalOnExpression("'${iot.providers.device-registry.type:}' == 'redis' || '${iot.providers.device-session.type:}' == 'redis'")
@EnableConfigurationProperties(RedisProviderProperties.class)
public class RedisProviderAutoConfiguration {
    @Bean(destroyMethod = "destroy")
    @ConditionalOnMissingBean(RedisConnectionFactory.class)
    LettuceConnectionFactory iotRedisConnectionFactory(RedisProviderProperties properties) {
        RedisStandaloneConfiguration configuration = new RedisStandaloneConfiguration(
            properties.getHost(), properties.getPort());
        configuration.setDatabase(properties.getDatabase());
        String username = properties.getUsername();
        if (username != null && !username.isBlank()) configuration.setUsername(username);
        String password = properties.getPassword();
        if (password != null && !password.isBlank()) configuration.setPassword(RedisPassword.of(password));
        return new LettuceConnectionFactory(configuration);
    }

    @Bean
    @ConditionalOnMissingBean(StringRedisTemplate.class)
    StringRedisTemplate iotStringRedisTemplate(RedisConnectionFactory connectionFactory) {
        return new StringRedisTemplate(connectionFactory);
    }
}
